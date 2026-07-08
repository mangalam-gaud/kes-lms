import { Queue } from 'bullmq';
import { createBullConnection } from '../config/bull';

const connection = createBullConnection();

export const aiQueue = new Queue('ai-processing', {
  connection,
  defaultJobOptions: {
    attempts: 2,
    backoff: { type: 'exponential', delay: 3000 },
    removeOnComplete: { age: 86400 },
    removeOnFail: { age: 604800 },
  },
});
