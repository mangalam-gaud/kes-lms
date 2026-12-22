import { AIProviderStatus } from '@prisma/client';
import { AIRepository } from './repository';
import { BadRequestError, NotFoundError } from '../../utils/errors';
import { eventBus, EVENTS } from '../../events';
import { env } from '../../config/env';
import { encryptApiKey, decryptApiKey, maskApiKey, safeMaskEncrypted } from './crypto';
import {
  AI_GUARDRAIL_LIMITS,
  buildProviderSlug,
  classifyProviderError,
  extractProviderFamily,
  isAnthropicEndpoint,
  validateProviderUrl,
} from './guardrails';
import { aiRoundRobinPool } from './roundRobinPool';

const repo = new AIRepository();

function stripAndMask(provider: any, rawKeyOverride?: string) {
  const { apiKeyEncrypted, ...rest } = provider;
  return {
    ...rest,
    family: extractProviderFamily(provider.providerName, provider.baseUrl),
    apiKeyMasked: rawKeyOverride ? maskApiKey(rawKeyOverride) : safeMaskEncrypted(apiKeyEncrypted),
  };
}

async function probeProviderEndpoint(provider: {
  providerName: string;
  baseUrl: string | null;
  chatEndpoint: string | null;
  modelName: string | null;
  apiKeyEncrypted: string;
}, timeoutMs: number) {
  const urlCheck = validateProviderUrl(provider.baseUrl, provider.providerName);
  if (!urlCheck.valid) {
    return {
      ok: false,
      status: 400,
      message: urlCheck.reason || 'Blocked provider URL.',
    };
  }

  let apiKey: string;
  try {
    apiKey = decryptApiKey(provider.apiKeyEncrypted);
  } catch {
    return {
      ok: false,
      status: 401,
      message: 'Stored API key could not be decrypted. Please re-enter the API key.',
    };
  }

  const baseUrl = provider.baseUrl?.replace(/\/$/, '') || '';
  const endpoint = provider.chatEndpoint || '/v1/chat/completions';
  const url = `${baseUrl}${endpoint}`;
  const anthropic = isAnthropicEndpoint(baseUrl, endpoint);

  const headers: Record<string, string> = anthropic
    ? {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      }
    : {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      };

  const body = anthropic
    ? {
        model: provider.modelName || 'claude-3-5-haiku-latest',
        max_tokens: 10,
        messages: [{ role: 'user', content: 'Respond with: OK' }],
      }
    : {
        model: provider.modelName || 'gpt-4o-mini',
        messages: [{ role: 'user', content: 'Respond with: OK' }],
        max_tokens: 10,
      };

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      redirect: 'error',
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!response.ok) {
      let detail = response.statusText || '';
      try {
        const text = await response.text();
        if (text) detail = text.slice(0, 220);
      } catch {
        // ignore body parse failure
      }
      return { ok: false, status: response.status, message: detail };
    }

    return { ok: true, status: response.status, message: 'Provider responded successfully' };
  } catch (error: any) {
    return { ok: false, status: undefined, message: error?.message || 'Connection failed' };
  }
}

export class AIService {
  async listProviders(query: any) {
    const result = await repo.findAllProviders(query);
    return {
      data: result.data.map((p: any) => stripAndMask(p)),
      meta: result.meta,
    };
  }

  async getQueueSnapshot() {
    return aiRoundRobinPool.getQueueSnapshot();
  }

  async getProvider(id: string) {
    const provider = await repo.findProviderById(id);
    if (!provider) throw new NotFoundError('AI Provider not found');
    return stripAndMask(provider);
  }

  async createProvider(data: any) {
    const slug = buildProviderSlug(data.providerName);
    if (slug.length < 2) {
      throw new BadRequestError('Provider ID must contain at least 2 alphanumeric characters');
    }

    const existing = await repo.findProviderByName(slug);
    if (existing) {
      throw new BadRequestError(`Provider ID "${slug}" already exists. Use a unique name like "${slug}-2".`);
    }

    const urlCheck = validateProviderUrl(data.baseUrl, slug);
    if (!urlCheck.valid) {
      throw new BadRequestError(urlCheck.reason || 'Invalid Base URL');
    }

    const allExisting = await repo.findAllForFamilyCount();
    const maxTotal = Math.max(env.maxSavedAIProviders, 60);
    if (allExisting.length >= maxTotal) {
      throw new BadRequestError(`Maximum ${maxTotal} saved provider keys allowed`);
    }

    const family = extractProviderFamily(slug, data.baseUrl);
    const familyCount = allExisting.filter(
      (p) => extractProviderFamily(p.providerName, p.baseUrl) === family
    ).length;
    if (familyCount >= AI_GUARDRAIL_LIMITS.MAX_KEYS_PER_PROVIDER_FAMILY) {
      throw new BadRequestError(
        `Maximum ${AI_GUARDRAIL_LIMITS.MAX_KEYS_PER_PROVIDER_FAMILY} API keys allowed for "${family}".`
      );
    }

    const shouldJoinQueue = Boolean(data.joinQueue);
    const activeCount = await repo.countActiveProviders();
    const joinAllowed = shouldJoinQueue && activeCount < AI_GUARDRAIL_LIMITS.MAX_ROUND_ROBIN_SLOTS;

    if (shouldJoinQueue && !joinAllowed) {
      throw new BadRequestError(
        `Round-robin queue is full (${AI_GUARDRAIL_LIMITS.MAX_ROUND_ROBIN_SLOTS}/${AI_GUARDRAIL_LIMITS.MAX_ROUND_ROBIN_SLOTS} active). Remove a key first or save to standby.`
      );
    }

    const provider = await repo.createProvider({
      providerName: slug,
      displayName: data.displayName.trim(),
      apiKeyEncrypted: encryptApiKey(data.apiKey.trim()),
      baseUrl: data.baseUrl?.trim() || null,
      chatEndpoint: data.chatEndpoint?.trim() || '/v1/chat/completions',
      modelName: data.modelName?.trim() || null,
      priority: data.priority || 10,
      isEnabled: true,
      isActive: joinAllowed,
      status: joinAllowed ? AIProviderStatus.ACTIVE : AIProviderStatus.INACTIVE,
      healthCheckInterval: data.healthCheckInterval || 300,
    });

    await repo.createEvent(
      provider.id,
      'HEALTH_CHECK',
      joinAllowed
        ? `Provider key added directly to round-robin queue (family: ${family})`
        : `Provider key saved to standby (family: ${family})`
    );

    return stripAndMask(provider, data.apiKey.trim());
  }

  async batchCreateProviders(data: any) {
    const baseSlug = buildProviderSlug(data.baseProviderName);
    if (baseSlug.length < 2) {
      throw new BadRequestError('Base provider name is invalid');
    }

    const urlCheck = validateProviderUrl(data.baseUrl, baseSlug);
    if (!urlCheck.valid) {
      throw new BadRequestError(urlCheck.reason || 'Invalid Base URL');
    }

    const allExisting = await repo.findAllForFamilyCount();
    const existingNames = new Set(allExisting.map((p) => p.providerName.toLowerCase()));
    const family = extractProviderFamily(baseSlug, data.baseUrl);
    const familyCount = allExisting.filter(
      (p) => extractProviderFamily(p.providerName, p.baseUrl) === family
    ).length;

    if (familyCount + data.entries.length > AI_GUARDRAIL_LIMITS.MAX_KEYS_PER_PROVIDER_FAMILY) {
      throw new BadRequestError(
        `Family "${family}" allows up to ${AI_GUARDRAIL_LIMITS.MAX_KEYS_PER_PROVIDER_FAMILY} keys (${familyCount} already saved, ${data.entries.length} requested).`
      );
    }

    let activeCount = await repo.countActiveProviders();
    const created: any[] = [];
    const standbyOverflow: string[] = [];

    let nextNumber = 1;
    for (const entry of data.entries) {
      while (existingNames.has(`${baseSlug}-${nextNumber}`)) {
        nextNumber += 1;
      }

      const slug = `${baseSlug}-${nextNumber}`;
      const displayName = entry.label?.trim() || `${data.displayPrefix.trim()} ${nextNumber}`;
      existingNames.add(slug);
      nextNumber += 1;

      const canJoin =
        Boolean(data.joinQueue) && activeCount < AI_GUARDRAIL_LIMITS.MAX_ROUND_ROBIN_SLOTS;
      if (canJoin) {
        activeCount += 1;
      } else if (data.joinQueue) {
        standbyOverflow.push(displayName);
      }

      const provider = await repo.createProvider({
        providerName: slug,
        displayName,
        apiKeyEncrypted: encryptApiKey(entry.apiKey.trim()),
        baseUrl: data.baseUrl?.trim() || null,
        chatEndpoint: data.chatEndpoint?.trim() || '/v1/chat/completions',
        modelName: entry.modelName?.trim() || data.modelName?.trim() || null,
        priority: data.priority || 10,
        isEnabled: true,
        isActive: canJoin,
        status: canJoin ? AIProviderStatus.ACTIVE : AIProviderStatus.INACTIVE,
        healthCheckInterval: data.healthCheckInterval || 300,
      });

      await repo.createEvent(
        provider.id,
        'HEALTH_CHECK',
        canJoin
          ? `Added in batch to round-robin queue (${displayName})`
          : `Added in batch to standby (${displayName})`
      );

      created.push(stripAndMask(provider, entry.apiKey.trim()));
    }

    return {
      created,
      count: created.length,
      addedToQueue: created.filter((c) => c.isActive).length,
      standbyOverflow,
    };
  }

  async updateProvider(id: string, data: any) {
    const provider = await repo.findProviderById(id);
    if (!provider) throw new NotFoundError('AI Provider not found');

    if (data.baseUrl !== undefined && data.baseUrl !== '') {
      const urlCheck = validateProviderUrl(data.baseUrl, provider.providerName);
      if (!urlCheck.valid) {
        throw new BadRequestError(urlCheck.reason || 'Invalid Base URL');
      }
    }

    const updateData: any = {};
    if (data.displayName) updateData.displayName = data.displayName.trim();
    if (data.apiKey) updateData.apiKeyEncrypted = encryptApiKey(data.apiKey.trim());
    if (data.baseUrl !== undefined) updateData.baseUrl = data.baseUrl?.trim() || null;
    if (data.chatEndpoint !== undefined) updateData.chatEndpoint = data.chatEndpoint?.trim() || null;
    if (data.modelName !== undefined) updateData.modelName = data.modelName?.trim() || null;
    if (data.priority) updateData.priority = data.priority;
    if (data.isEnabled !== undefined) updateData.isEnabled = data.isEnabled;
    if (data.healthCheckInterval) updateData.healthCheckInterval = data.healthCheckInterval;

    // Replacing an expired/failed key clears its error status so admin can re-queue/test cleanly
    if (data.apiKey && (provider.status === AIProviderStatus.FAILED || provider.status === AIProviderStatus.DEGRADED)) {
      updateData.status = AIProviderStatus.INACTIVE;
      updateData.failureCount = 0;
      aiRoundRobinPool.clearQuarantine(id);
      await repo.createEvent(id, 'RECOVERY', 'API key rotated/replaced; cleared from error queue');
    }

    const updated = await repo.updateProvider(id, updateData);
    return stripAndMask(updated, data.apiKey?.trim());
  }

  async deleteProvider(id: string) {
    const provider = await repo.findProviderById(id);
    if (!provider) throw new NotFoundError('AI Provider not found');
    aiRoundRobinPool.clearQuarantine(id);
    await repo.deleteProvider(id);
  }

  async activateProvider(id: string) {
    const provider = await repo.findProviderById(id);
    if (!provider) throw new NotFoundError('AI Provider not found');

    if (!provider.isActive) {
      const activeCount = await repo.countActiveProviders();
      if (activeCount >= AI_GUARDRAIL_LIMITS.MAX_ROUND_ROBIN_SLOTS) {
        throw new BadRequestError(
          `Round-robin queue already has the maximum ${AI_GUARDRAIL_LIMITS.MAX_ROUND_ROBIN_SLOTS} active keys.`
        );
      }
    }

    const activated = await repo.activateProvider(id);
    aiRoundRobinPool.clearQuarantine(id);
    await repo.createEvent(id, 'RECOVERY', 'Added to active round-robin queue');
    eventBus.emit(EVENTS.AI_PROVIDER_RECOVERED, { providerId: id, providerName: provider.providerName });

    return stripAndMask(activated);
  }

  async deactivateProvider(id: string) {
    const provider = await repo.findProviderById(id);
    if (!provider) throw new NotFoundError('AI Provider not found');

    const updated = await repo.updateProvider(id, {
      isActive: false,
      status: AIProviderStatus.INACTIVE,
      lastHealthCheck: new Date(),
    });
    await repo.createEvent(id, 'HEALTH_CHECK', 'Removed from active round-robin queue to standby');

    return stripAndMask(updated);
  }

  async disableProvider(id: string) {
    const provider = await repo.findProviderById(id);
    if (!provider) throw new NotFoundError('AI Provider not found');

    const updated = await repo.updateProvider(id, {
      isEnabled: false,
      isActive: false,
      status: AIProviderStatus.DISABLED,
    });
    await repo.createEvent(id, 'HEALTH_CHECK', 'Provider disabled');
    return stripAndMask(updated);
  }

  async testProvider(id: string) {
    const provider = await repo.findProviderById(id);
    if (!provider) throw new NotFoundError('AI Provider not found');

    const result = await probeProviderEndpoint(provider, AI_GUARDRAIL_LIMITS.TEST_TIMEOUT_MS);

    if (!result.ok) {
      const classified = classifyProviderError(result.status, result.message);
      await aiRoundRobinPool.quarantineProvider(id, classified);
      return {
        success: false,
        quarantined: true,
        category: classified.category,
        httpStatus: result.status ?? null,
        message: classified.summary,
      };
    }

    aiRoundRobinPool.clearQuarantine(id);
    const activeCount = await repo.countActiveProviders();
    const canRestore =
      provider.isActive || activeCount < AI_GUARDRAIL_LIMITS.MAX_ROUND_ROBIN_SLOTS;

    await repo.updateProvider(id, {
      status: canRestore ? AIProviderStatus.ACTIVE : AIProviderStatus.INACTIVE,
      isActive: provider.isActive,
      failureCount: 0,
      lastHealthCheck: new Date(),
    });
    await repo.createEvent(id, 'RECOVERY', 'Provider test successful');
    eventBus.emit(EVENTS.AI_PROVIDER_RECOVERED, { providerId: id, providerName: provider.providerName });

    return {
      success: true,
      quarantined: false,
      message: 'Provider responded successfully',
    };
  }

  async retryAndRestoreProvider(id: string) {
    const provider = await repo.findProviderById(id);
    if (!provider) throw new NotFoundError('AI Provider not found');

    const result = await probeProviderEndpoint(provider, AI_GUARDRAIL_LIMITS.TEST_TIMEOUT_MS);
    if (!result.ok) {
      const classified = classifyProviderError(result.status, result.message);
      await aiRoundRobinPool.quarantineProvider(id, classified);
      return {
        restored: false,
        category: classified.category,
        message: `Still failing: ${classified.summary}`,
      };
    }

    const activeCount = await repo.countActiveProviders();
    if (!provider.isActive && activeCount >= AI_GUARDRAIL_LIMITS.MAX_ROUND_ROBIN_SLOTS) {
      aiRoundRobinPool.clearQuarantine(id);
      await repo.updateProvider(id, {
        status: AIProviderStatus.INACTIVE,
        isActive: false,
        isEnabled: true,
        failureCount: 0,
        lastHealthCheck: new Date(),
      });
      await repo.createEvent(id, 'RECOVERY', 'Key healthy again; moved to standby (queue full at 20).');
      return {
        restored: true,
        inQueue: false,
        message: 'Key recovered and moved to standby because 20 slots are already active.',
      };
    }

    aiRoundRobinPool.clearQuarantine(id);
    await repo.activateProvider(id);
    await repo.createEvent(id, 'RECOVERY', 'Key passed retry check and re-entered round-robin queue.');
    eventBus.emit(EVENTS.AI_PROVIDER_RECOVERED, { providerId: id, providerName: provider.providerName });

    return {
      restored: true,
      inQueue: true,
      message: `"${provider.displayName}" recovered and re-entered the round-robin queue.`,
    };
  }

  async retryAllQuarantined() {
    const snapshot = await aiRoundRobinPool.getQueueSnapshot();
    const results: Array<{ id: string; displayName: string; restored: boolean; message: string }> = [];

    for (const item of snapshot.errorQueue) {
      const res = await this.retryAndRestoreProvider(item.id);
      results.push({
        id: item.id,
        displayName: item.displayName,
        restored: res.restored,
        message: res.message,
      });
    }

    return {
      tested: results.length,
      restoredCount: results.filter((r) => r.restored).length,
      results,
    };
  }

  async testNextRotationSlot() {
    const order = await aiRoundRobinPool.getRotationOrder();
    if (order.length === 0) {
      return {
        success: false,
        message: 'No active keys in the round-robin queue. Add or activate at least 1 key.',
        attempts: [],
      };
    }

    const attempts: Array<{ id: string; displayName: string; ok: boolean; message: string }> = [];
    for (const candidate of order) {
      aiRoundRobinPool.recordRequestHit(candidate.id);
      const res = await probeProviderEndpoint(candidate, AI_GUARDRAIL_LIMITS.TEST_TIMEOUT_MS);
      if (res.ok) {
        await repo.markProviderUsed(candidate.id);
        await repo.updateProviderStatus(candidate.id, AIProviderStatus.ACTIVE, 0);
        attempts.push({
          id: candidate.id,
          displayName: candidate.displayName,
          ok: true,
          message: 'Responded OK',
        });
        return {
          success: true,
          servedBy: candidate.displayName,
          providerName: candidate.providerName,
          failedOver: attempts.length > 1,
          attempts,
        };
      }

      const classified = classifyProviderError(res.status, res.message);
      await aiRoundRobinPool.quarantineProvider(candidate.id, classified);
      attempts.push({
        id: candidate.id,
        displayName: candidate.displayName,
        ok: false,
        message: `Quarantined (${classified.category}): ${classified.summary}`,
      });
    }

    return {
      success: false,
      message: 'All active keys failed and were moved to the Error/Expired queue.',
      attempts,
    };
  }

  async performHealthCheck(providerId: string) {
    const provider = await repo.findProviderById(providerId);
    if (!provider || !provider.isEnabled) return;

    const result = await probeProviderEndpoint(provider, 10000);
    if (result.ok) {
      if (provider.status === AIProviderStatus.FAILED || provider.status === AIProviderStatus.DEGRADED) {
        await repo.createEvent(providerId, 'RECOVERY', 'Provider recovered during health check');
        eventBus.emit(EVENTS.AI_PROVIDER_RECOVERED, { providerId, providerName: provider.providerName });
      }
      aiRoundRobinPool.clearQuarantine(providerId);
      await repo.updateProviderStatus(providerId, AIProviderStatus.ACTIVE, 0);
    } else {
      const classified = classifyProviderError(result.status, result.message);
      await aiRoundRobinPool.quarantineProvider(providerId, classified);
    }
  }

  async getProviderEvents(id: string) {
    const provider = await repo.findProviderById(id);
    if (!provider) throw new NotFoundError('AI Provider not found');
    return provider.events;
  }

  getDecryptedKey(_providerId: string): string | null {
    return null;
  }

  async listKnowledge(query: any) {
    return repo.findAllKnowledge(query);
  }

  async getKnowledge(id: string) {
    const knowledge = await repo.findKnowledgeById(id);
    if (!knowledge) throw new NotFoundError('Knowledge not found');
    return knowledge;
  }

  async deleteKnowledge(id: string) {
    const knowledge = await repo.findKnowledgeById(id);
    if (!knowledge) throw new NotFoundError('Knowledge not found');
    await repo.deleteKnowledge(id);
  }

  async getAnalytics() {
    return repo.getAnalytics();
  }

  async getKnowledgeAnalytics(teacherId?: string) {
    return repo.getKnowledgeAnalytics(teacherId);
  }
}
