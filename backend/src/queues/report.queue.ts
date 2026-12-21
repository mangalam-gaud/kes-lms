import { logger } from '../utils/logger';

// MOCKED — inline stub instead of BullMQ queue
export const reportQueue = {
  add: async (name: string, data: Record<string, unknown>, _opts?: Record<string, unknown>) => {
    logger.info(`[inline-queue:report] Stubbed job ${name}`, data);
    return { id: `inline-report-${Date.now()}`, name, data };
  },
  close: async () => undefined,
};
