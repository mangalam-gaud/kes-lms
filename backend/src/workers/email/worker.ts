import { logger } from '../../utils/logger';
import { sendEmail } from '../../utils/email';

export interface EmailJobData {
  to: string;
  subject: string;
  html?: string;
  text?: string;
}

export async function processEmailJob(data: EmailJobData): Promise<void> {
  const { to, subject, html, text } = data;
  logger.info('Processing email job inline', { to, subject });
  await sendEmail({ to, subject, html: html ?? '', text });
}

export default { processEmailJob };
