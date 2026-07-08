import crypto from 'crypto';
import { AIRepository } from './repository';
import { BadRequestError, NotFoundError } from '../../utils/errors';
import { eventBus, EVENTS } from '../../events';
import { AIProviderStatus } from '@prisma/client';
import { env } from '../../config/env';

const ALGORITHM = 'aes-256-gcm';
const ENCRYPTION_KEY = (() => {
  const key = process.env.AI_ENCRYPTION_KEY;
  if (!key && env.isProduction()) throw new Error('Missing required environment variable: AI_ENCRYPTION_KEY');
  return key || crypto.createHash('sha256').update(env.cookieSecret).digest('hex').slice(0, 32);
})();

function encrypt(text: string): string {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGORITHM, Buffer.from(ENCRYPTION_KEY, 'utf8'), iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag().toString('hex');
  return `${iv.toString('hex')}:${authTag}:${encrypted}`;
}

function decrypt(encrypted: string): string {
  const parts = encrypted.split(':');
  if (parts.length !== 3) throw new Error('Invalid encrypted key format');
  const [ivHex, authTagHex, data] = parts;
  const decipher = crypto.createDecipheriv(ALGORITHM, Buffer.from(ENCRYPTION_KEY, 'utf8'), Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));
  let decrypted = decipher.update(data, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

function maskApiKey(key: string): string {
  if (key.length <= 8) return key.slice(0, 4) + '****';
  return key.slice(0, 4) + '****' + key.slice(-4);
}

const repo = new AIRepository();

export class AIService {
  async listProviders(query: any) {
    return repo.findAllProviders(query);
  }

  async getProvider(id: string) {
    const provider = await repo.findProviderById(id);
    if (!provider) throw new NotFoundError('AI Provider not found');
    const { apiKeyEncrypted, ...rest } = provider;
    return { ...rest, apiKeyMasked: maskApiKey(decrypt(apiKeyEncrypted)) };
  }

  async createProvider(data: any) {
    const existing = await repo.findProviderByName(data.providerName);
    if (existing) throw new BadRequestError('Provider with this name already exists');

    const totalProviders = await repo.findAllProviders({ page: 1, limit: 1 });
    if (totalProviders.meta.total >= env.maxSavedAIProviders) {
      throw new BadRequestError(`Maximum ${env.maxSavedAIProviders} providers allowed`);
    }

    if (data.isActive) {
      const currentActive = await repo.findActiveProvider();
      if (currentActive) throw new BadRequestError('An active provider already exists. Deactivate it first.');
    }

    const encryptedKey = encrypt(data.apiKey);
    const providerData = {
      providerName: data.providerName,
      displayName: data.displayName,
      apiKeyEncrypted: encryptedKey,
      baseUrl: data.baseUrl || null,
      chatEndpoint: data.chatEndpoint || null,
      modelName: data.modelName || null,
      priority: data.priority || 10,
      isActive: data.isActive || false,
      status: AIProviderStatus.INACTIVE,
      healthCheckInterval: data.healthCheckInterval || 300,
    };

    const provider = await repo.createProvider(providerData);
    await repo.createEvent(provider.id, 'HEALTH_CHECK', 'Provider created');

    const { apiKeyEncrypted, ...rest } = provider;
    return { ...rest, apiKeyMasked: maskApiKey(data.apiKey) };
  }

  async updateProvider(id: string, data: any) {
    const provider = await repo.findProviderById(id);
    if (!provider) throw new NotFoundError('AI Provider not found');

    const updateData: any = {};
    if (data.displayName) updateData.displayName = data.displayName;
    if (data.apiKey) updateData.apiKeyEncrypted = encrypt(data.apiKey);
    if (data.baseUrl !== undefined) updateData.baseUrl = data.baseUrl;
    if (data.chatEndpoint !== undefined) updateData.chatEndpoint = data.chatEndpoint;
    if (data.modelName !== undefined) updateData.modelName = data.modelName;
    if (data.priority) updateData.priority = data.priority;
    if (data.isEnabled !== undefined) updateData.isEnabled = data.isEnabled;
    if (data.healthCheckInterval) updateData.healthCheckInterval = data.healthCheckInterval;

    const updated = await repo.updateProvider(id, updateData);
    const { apiKeyEncrypted, ...rest } = updated;
    return { ...rest, apiKeyMasked: data.apiKey ? maskApiKey(data.apiKey) : maskApiKey(decrypt(provider.apiKeyEncrypted)) };
  }

  async deleteProvider(id: string) {
    const provider = await repo.findProviderById(id);
    if (!provider) throw new NotFoundError('AI Provider not found');
    await repo.deleteProvider(id);
  }

  async activateProvider(id: string) {
    const provider = await repo.findProviderById(id);
    if (!provider) throw new NotFoundError('AI Provider not found');
    if (!provider.isEnabled) throw new BadRequestError('Cannot activate a disabled provider');

    await repo.deactivateAllProviders();
    const activated = await repo.activateProvider(id);
    await repo.createEvent(id, 'HEALTH_CHECK', 'Provider activated manually');
    eventBus.emit(EVENTS.AI_PROVIDER_RECOVERED, { providerId: id, providerName: provider.providerName });

    const { apiKeyEncrypted, ...rest } = activated;
    return { ...rest, apiKeyMasked: maskApiKey(decrypt(apiKeyEncrypted)) };
  }

  async deactivateProvider(id: string) {
    const provider = await repo.findProviderById(id);
    if (!provider) throw new NotFoundError('AI Provider not found');

    const updated = await repo.updateProviderStatus(id, AIProviderStatus.INACTIVE);
    await repo.createEvent(id, 'HEALTH_CHECK', 'Provider deactivated manually');
    await repo.updateProvider(id, { isActive: false });

    const { apiKeyEncrypted, ...rest } = updated;
    return { ...rest, apiKeyMasked: maskApiKey(decrypt(apiKeyEncrypted)) };
  }

  async disableProvider(id: string) {
    const provider = await repo.findProviderById(id);
    if (!provider) throw new NotFoundError('AI Provider not found');

    const updated = await repo.updateProvider(id, { isEnabled: false, isActive: false, status: AIProviderStatus.DISABLED });
    await repo.createEvent(id, 'HEALTH_CHECK', 'Provider disabled');
    return updated;
  }

  async testProvider(id: string) {
    const provider = await repo.findProviderById(id);
    if (!provider) throw new NotFoundError('AI Provider not found');

    const apiKey = decrypt(provider.apiKeyEncrypted);
    const baseUrl = provider.baseUrl?.replace(/\/$/, '') || '';
    const endpoint = provider.chatEndpoint || '/v1/chat/completions';
    const url = `${baseUrl}${endpoint}`;

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: provider.modelName || 'gpt-3.5-turbo',
          messages: [{ role: 'user', content: 'Respond with: OK' }],
          max_tokens: 10,
        }),
        signal: AbortSignal.timeout(15000),
      });

      if (!response.ok) {
        await repo.updateProviderStatus(id, AIProviderStatus.FAILED);
        await repo.createEvent(id, 'ERROR', `Test failed: ${response.status} ${response.statusText}`);
        return { success: false, message: `Provider returned status ${response.status}` };
      }

      await repo.updateProviderStatus(id, AIProviderStatus.ACTIVE);
      await repo.createEvent(id, 'RECOVERY', 'Provider test successful');
      return { success: true, message: 'Provider responded successfully' };
    } catch (error: any) {
      await repo.updateProviderStatus(id, AIProviderStatus.FAILED);
      await repo.createEvent(id, 'ERROR', `Test error: ${error.message}`);
      return { success: false, message: error.message };
    }
  }

  async performHealthCheck(providerId: string) {
    const provider = await repo.findProviderById(providerId);
    if (!provider || !provider.isEnabled) return;

    const apiKey = decrypt(provider.apiKeyEncrypted);
    const baseUrl = provider.baseUrl?.replace(/\/$/, '') || '';
    const endpoint = provider.chatEndpoint || '/v1/chat/completions';

    try {
      const response = await fetch(`${baseUrl}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: provider.modelName || 'gpt-3.5-turbo',
          messages: [{ role: 'user', content: 'ping' }],
          max_tokens: 5,
        }),
        signal: AbortSignal.timeout(10000),
      });

      if (response.ok) {
        if (provider.status === AIProviderStatus.FAILED) {
          await repo.createEvent(providerId, 'RECOVERY', 'Provider recovered');
          eventBus.emit(EVENTS.AI_PROVIDER_RECOVERED, { providerId, providerName: provider.providerName });
        }
        await repo.updateProviderStatus(providerId, AIProviderStatus.ACTIVE, 0);
      } else {
        const newCount = provider.failureCount + 1;
        await repo.updateProviderStatus(providerId, AIProviderStatus.FAILED, newCount);
        await repo.createEvent(providerId, 'ERROR', `Health check failed: ${response.status}`);
        eventBus.emit(EVENTS.AI_PROVIDER_FAILED, { providerId, providerName: provider.providerName });
      }
    } catch (error: any) {
      const newCount = provider.failureCount + 1;
      await repo.updateProviderStatus(providerId, AIProviderStatus.FAILED, newCount);
      await repo.createEvent(providerId, 'ERROR', `Health check error: ${error.message}`);
      eventBus.emit(EVENTS.AI_PROVIDER_FAILED, { providerId, providerName: provider.providerName });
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
