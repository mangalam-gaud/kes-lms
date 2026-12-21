import { logger } from '../utils/logger';

// MOCKED — inline stub instead of BullMQ queue
export const aiQueue = {
  add: async (name: string, data: Record<string, unknown>, _opts?: Record<string, unknown>) => {
    logger.info(`[inline-queue:ai] Stubbed job ${name}`, data);
    return { id: `inline-ai-${Date.now()}`, name, data };
  },
  close: async () => undefined,
};
