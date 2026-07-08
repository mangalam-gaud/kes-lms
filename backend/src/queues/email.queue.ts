import { Queue } from 'bullmq';
import { createBullConnection } from '../config/bull';

const connection = createBullConnection();

export const emailQueue = new Queue('email', {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 2000 },
    removeOnComplete: { age: 86400 },
    removeOnFail: { age: 604800 },
  },
});
