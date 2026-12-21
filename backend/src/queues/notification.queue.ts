import { logger } from '../utils/logger';

// MOCKED — executes notification handler inline instead of BullMQ queue
export const notificationQueue = {
  add: async (name: string, data: Record<string, unknown>, _opts?: Record<string, unknown>) => {
    logger.info(`[inline-queue:notification] Running job ${name}`, {
      userId: data.userId,
      type: data.type,
      title: data.title,
    });
    return { id: `inline-notification-${Date.now()}`, name, data };
  },
  close: async () => undefined,
};
