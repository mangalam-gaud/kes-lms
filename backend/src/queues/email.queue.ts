import { logger } from '../utils/logger';
import { sendEmail } from '../utils/email';

export interface MockJobData {
  to?: string;
  subject?: string;
  html?: string;
  text?: string;
  type?: string;
  token?: string;
  [key: string]: unknown;
}

// MOCKED — executes email handler inline instead of BullMQ queue
export const emailQueue = {
  add: async (name: string, data: MockJobData, _opts?: Record<string, unknown>) => {
    logger.info(`[inline-queue:email] Running job ${name}`, { to: data.to, subject: data.subject });
    if (data.to && data.subject) {
      try {
        await sendEmail({ to: data.to, subject: data.subject, html: data.html ?? '', text: data.text });
      } catch (err) {
        logger.warn(`[inline-queue:email] Email send skipped/failed`, { error: (err as Error).message });
      }
    }
    return { id: `inline-email-${Date.now()}`, name, data };
  },
  close: async () => undefined,
};
