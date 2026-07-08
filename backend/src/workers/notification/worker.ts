import { Worker, Job } from 'bullmq';
import { logger } from '../../utils/logger';
import { createBullConnection } from '../../config/bull';

const connection = createBullConnection();

const worker = new Worker(
  'notification',
  async (job: Job) => {
    const { userId, type, title } = job.data;
    logger.info(`Processing notification job ${job.id}`, { userId, type, title });
  },
  { connection, concurrency: 10 }
);

worker.on('completed', (job) => {
  logger.info(`Notification job ${job.id} completed`);
});

worker.on('failed', (job, err) => {
  logger.error(`Notification job ${job?.id} failed`, { error: err.message });
});

export default worker;
