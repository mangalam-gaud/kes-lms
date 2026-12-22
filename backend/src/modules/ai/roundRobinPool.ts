import { AIProviderStatus } from '@prisma/client';
import { prisma } from '../../config/database';
import { eventBus, EVENTS } from '../../events';
import { logger } from '../../utils/logger';
import {
  AI_GUARDRAIL_LIMITS,
  type AIErrorCategory,
  type ClassifiedAIError,
  extractProviderFamily,
} from './guardrails';
import { safeMaskEncrypted } from './crypto';

interface QuarantineRecord {
  category: AIErrorCategory;
  httpStatus?: number;
  message: string;
  quarantinedAt: string;
}

const RATE_WINDOW_MS = 60_000;

class AIRoundRobinPool {
  private cursor = 0;
  private totalRotations = 0;
  private lastServedId: string | null = null;
  private requestTimestamps = new Map<string, number[]>();
  private quarantineMeta = new Map<string, QuarantineRecord>();

  private pruneWindow(providerId: string): number[] {
    const now = Date.now();
    const list = (this.requestTimestamps.get(providerId) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
    if (list.length === 0) {
      this.requestTimestamps.delete(providerId);
    } else {
      this.requestTimestamps.set(providerId, list);
    }
    return list;
  }

  public recordRequestHit(providerId: string): number {
    const list = this.pruneWindow(providerId);
    list.push(Date.now());
    this.requestTimestamps.set(providerId, list);
    this.totalRotations += 1;
    this.lastServedId = providerId;
    return list.length;
  }

  public getRequestsInWindow(providerId: string): number {
    return this.pruneWindow(providerId).length;
  }

  public isWithinRateLimit(providerId: string): boolean {
    return this.getRequestsInWindow(providerId) < AI_GUARDRAIL_LIMITS.MAX_REQUESTS_PER_KEY_PER_MINUTE;
  }

  /**
   * Returns all eligible active providers ordered starting from the current round-robin slot.
   * Dynamically scales to however many healthy keys are active (1, 2, 3, ... up to 20 max).
   * Atomically advances the cursor so concurrent requests distribute simultaneously across keys.
   */
  public async getRotationOrder(excludeIds: string[] = []) {
    const active = await prisma.aIProvider.findMany({
      where: {
        isActive: true,
        isEnabled: true,
        status: AIProviderStatus.ACTIVE,
        ...(excludeIds.length > 0 ? { id: { notIn: excludeIds } } : {}),
      },
      orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }],
      take: AI_GUARDRAIL_LIMITS.MAX_ROUND_ROBIN_SLOTS,
    });

    if (active.length === 0) return [];

    // Filter out keys that hit their per-minute safety guardrail unless every key is saturated
    const underLimit = active.filter((p) => this.isWithinRateLimit(p.id));
    const pool = underLimit.length > 0 ? underLimit : active;

    const startIndex = this.cursor % pool.length;
    this.cursor = (startIndex + 1) % pool.length;

    return [...pool.slice(startIndex), ...pool.slice(0, startIndex)];
  }

  /**
   * Removes a failing/expired/rate-limited key from the active round-robin rotation
   * and records it inside the Error / Expired Queue.
   */
  public async quarantineProvider(providerId: string, classified: ClassifiedAIError) {
    const nowIso = new Date().toISOString();
    const record: QuarantineRecord = {
      category: classified.category,
      httpStatus: classified.httpStatus,
      message: classified.summary,
      quarantinedAt: nowIso,
    };
    this.quarantineMeta.set(providerId, record);

    const existing = await prisma.aIProvider.findUnique({
      where: { id: providerId },
      select: { id: true, providerName: true, displayName: true, failureCount: true, isActive: true },
    });
    if (!existing) return;

    const nextStatus =
      classified.targetStatus === 'DEGRADED' ? AIProviderStatus.DEGRADED : AIProviderStatus.FAILED;

    await prisma.aIProvider.update({
      where: { id: providerId },
      data: {
        isActive: false,
        status: nextStatus,
        failureCount: { increment: 1 },
        lastHealthCheck: new Date(),
      },
    });

    await prisma.aIProviderEvent.createMany({
      data: [
        {
          providerId,
          eventType: 'ERROR',
          message: `[${classified.category}] ${classified.summary}`,
        },
        ...(existing.isActive
          ? [
              {
                providerId,
                eventType: 'FAILOVER' as const,
                message: `Removed "${existing.displayName}" from active round-robin queue and moved to Error/Expired queue.`,
              },
            ]
          : []),
      ],
    });

    eventBus.emit(EVENTS.AI_PROVIDER_FAILED, {
      providerId,
      providerName: existing.providerName,
      category: classified.category,
      message: classified.summary,
    });

    logger.warn(
      { providerId, providerName: existing.providerName, category: classified.category },
      'AI provider quarantined and removed from round-robin queue'
    );
  }

  public clearQuarantine(providerId: string) {
    this.quarantineMeta.delete(providerId);
  }

  private inferCategoryFromMessage(message?: string | null): AIErrorCategory {
    const lower = (message || '').toLowerCase();
    if (lower.includes('[expired_key]') || lower.includes('expired') || lower.includes('401') || lower.includes('invalid api key')) {
      return 'EXPIRED_KEY';
    }
    if (lower.includes('[auth_failed]') || lower.includes('403') || lower.includes('unauthorized')) {
      return 'AUTH_FAILED';
    }
    if (lower.includes('[rate_limited]') || lower.includes('429') || lower.includes('quota') || lower.includes('rate limit')) {
      return 'RATE_LIMITED';
    }
    if (lower.includes('[timeout]') || lower.includes('timed out') || lower.includes('timeout')) {
      return 'TIMEOUT';
    }
    if (lower.includes('[network_error]') || lower.includes('econnrefused') || lower.includes('enotfound')) {
      return 'NETWORK_ERROR';
    }
    return 'SERVER_ERROR';
  }

  public async getQueueSnapshot() {
    const providers = await prisma.aIProvider.findMany({
      include: {
        events: {
          where: { eventType: { in: ['ERROR', 'FAILOVER', 'RECOVERY'] } },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
        _count: { select: { sessions: true, events: true } },
      },
      orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }],
    });

    const activeRaw = providers.filter(
      (p) => p.isActive && p.isEnabled && p.status === AIProviderStatus.ACTIVE
    );
    const activeCapped = activeRaw.slice(0, AI_GUARDRAIL_LIMITS.MAX_ROUND_ROBIN_SLOTS);
    const nextIdx = activeCapped.length > 0 ? this.cursor % activeCapped.length : -1;
    const nextProvider = nextIdx >= 0 ? activeCapped[nextIdx] : null;

    const familyCounts: Record<string, number> = {};
    for (const p of providers) {
      const fam = extractProviderFamily(p.providerName, p.baseUrl);
      familyCounts[fam] = (familyCounts[fam] || 0) + 1;
    }

    const activeQueue = activeCapped.map((p, index) => ({
      slot: index + 1,
      id: p.id,
      providerName: p.providerName,
      displayName: p.displayName,
      family: extractProviderFamily(p.providerName, p.baseUrl),
      modelName: p.modelName,
      baseUrl: p.baseUrl,
      chatEndpoint: p.chatEndpoint,
      priority: p.priority,
      status: p.status,
      isActive: p.isActive,
      isEnabled: p.isEnabled,
      failureCount: p.failureCount,
      lastUsedAt: p.lastUsedAt,
      lastHealthCheck: p.lastHealthCheck,
      apiKeyMasked: safeMaskEncrypted(p.apiKeyEncrypted),
      requestsInWindow: this.getRequestsInWindow(p.id),
      maxRequestsPerMinute: AI_GUARDRAIL_LIMITS.MAX_REQUESTS_PER_KEY_PER_MINUTE,
      isNextUp: nextProvider?.id === p.id,
      sessionsCount: p._count.sessions,
    }));

    const errorRaw = providers.filter(
      (p) => p.status === AIProviderStatus.FAILED || p.status === AIProviderStatus.DEGRADED
    );

    const errorQueue = errorRaw.map((p) => {
      const mem = this.quarantineMeta.get(p.id);
      const lastEvent = p.events[0];
      const errorMessage = mem?.message || lastEvent?.message || 'Removed from rotation after an error.';
      const errorCategory =
        mem?.category ||
        (p.status === AIProviderStatus.DEGRADED
          ? 'RATE_LIMITED'
          : this.inferCategoryFromMessage(errorMessage));
      const quarantinedAt = mem?.quarantinedAt || lastEvent?.createdAt?.toISOString() || p.updatedAt.toISOString();

      return {
        id: p.id,
        providerName: p.providerName,
        displayName: p.displayName,
        family: extractProviderFamily(p.providerName, p.baseUrl),
        modelName: p.modelName,
        baseUrl: p.baseUrl,
        chatEndpoint: p.chatEndpoint,
        priority: p.priority,
        status: p.status,
        failureCount: p.failureCount,
        lastHealthCheck: p.lastHealthCheck,
        apiKeyMasked: safeMaskEncrypted(p.apiKeyEncrypted),
        errorCategory,
        httpStatus: mem?.httpStatus ?? null,
        errorMessage,
        quarantinedAt,
      };
    });

    const standbyQueue = providers
      .filter(
        (p) =>
          p.status === AIProviderStatus.INACTIVE ||
          p.status === AIProviderStatus.DISABLED ||
          (!p.isActive && p.status === AIProviderStatus.ACTIVE)
      )
      .map((p) => ({
        id: p.id,
        providerName: p.providerName,
        displayName: p.displayName,
        family: extractProviderFamily(p.providerName, p.baseUrl),
        modelName: p.modelName,
        baseUrl: p.baseUrl,
        chatEndpoint: p.chatEndpoint,
        priority: p.priority,
        status: p.status,
        isEnabled: p.isEnabled,
        failureCount: p.failureCount,
        lastHealthCheck: p.lastHealthCheck,
        apiKeyMasked: safeMaskEncrypted(p.apiKeyEncrypted),
      }));

    const expiredCount = errorQueue.filter(
      (e) => e.errorCategory === 'EXPIRED_KEY' || e.errorCategory === 'AUTH_FAILED'
    ).length;
    const rateLimitedCount = errorQueue.filter((e) => e.errorCategory === 'RATE_LIMITED').length;

    return {
      activeQueue,
      errorQueue,
      standbyQueue,
      familyCounts,
      stats: {
        totalSaved: providers.length,
        activeCount: activeQueue.length,
        minSlots: AI_GUARDRAIL_LIMITS.MIN_ROUND_ROBIN_SLOTS,
        maxSlots: AI_GUARDRAIL_LIMITS.MAX_ROUND_ROBIN_SLOTS,
        maxKeysPerProvider: AI_GUARDRAIL_LIMITS.MAX_KEYS_PER_PROVIDER_FAMILY,
        maxBatchKeys: AI_GUARDRAIL_LIMITS.MAX_BATCH_KEYS,
        errorCount: errorQueue.length,
        expiredCount,
        rateLimitedCount,
        standbyCount: standbyQueue.length,
        nextProviderId: nextProvider?.id || null,
        nextProviderName: nextProvider?.displayName || null,
        lastServedId: this.lastServedId,
        totalRotations: this.totalRotations,
        requestsPerKeyPerMinuteLimit: AI_GUARDRAIL_LIMITS.MAX_REQUESTS_PER_KEY_PER_MINUTE,
      },
      guardrails: {
        ssrfProtection: true,
        httpsRequired: true,
        encryptionAtRest: 'AES-256-GCM',
        autoQuarantineOnErrors: ['401 Expired/Invalid Key', '403 Unauthorized', '429 Rate Limit', 'Timeout', 'Network/5xx'],
        promptLengthLimit: AI_GUARDRAIL_LIMITS.MAX_PROMPT_LENGTH,
        outputTokenLimit: AI_GUARDRAIL_LIMITS.MAX_OUTPUT_TOKENS,
        outputSecretRedaction: true,
      },
    };
  }
}

export const aiRoundRobinPool = new AIRoundRobinPool();
