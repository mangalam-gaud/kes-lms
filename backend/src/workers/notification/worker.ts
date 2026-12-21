import { logger } from '../../utils/logger';

export interface NotificationJobData {
  userId?: string;
  type?: string;
  title?: string;
  [key: string]: unknown;
}

export async function processNotificationJob(data: NotificationJobData): Promise<void> {
  const { userId, type, title } = data;
  logger.info('Processing notification job inline', { userId, type, title });
}

export default { processNotificationJob };
