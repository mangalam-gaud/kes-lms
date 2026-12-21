import { logger } from '../utils/logger';

// MOCKED — inline stub instead of BullMQ queue
export const recordingQueue = {
  add: async (name: string, data: Record<string, unknown>, _opts?: Record<string, unknown>) => {
    logger.info(`[inline-queue:recording] Stubbed job ${name}`, data);
    return { id: `inline-recording-${Date.now()}`, name, data };
  },
  close: async () => undefined,
};
