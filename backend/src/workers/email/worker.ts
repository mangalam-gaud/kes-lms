import { Worker, Job } from 'bullmq';
import { logger } from '../../utils/logger';
import { sendEmail } from '../../utils/email';
import { createBullConnection } from '../../config/bull';

const connection = createBullConnection();

const worker = new Worker(
  'email',
  async (job: Job) => {
    const { to, subject, html, text } = job.data;
    logger.info(`Processing email job ${job.id}`, { to, subject });
    await sendEmail({ to, subject, html, text });
  },
  { connection, concurrency: 5 }
);

worker.on('completed', (job) => {
  logger.info(`Email job ${job.id} completed`);
});

worker.on('failed', (job, err) => {
  logger.error(`Email job ${job?.id} failed`, { error: err.message });
});

worker.on('error', (err) => {
  logger.error('Email worker error', { error: err.message });
});

export default worker;
