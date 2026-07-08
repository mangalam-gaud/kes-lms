import { Queue } from 'bullmq';
import { createBullConnection } from '../config/bull';

const connection = createBullConnection();

export const recordingQueue = new Queue('recording', {
  connection,
  defaultJobOptions: {
    attempts: 2,
    backoff: { type: 'exponential', delay: 5000 },
    removeOnComplete: { age: 604800 },
    removeOnFail: { age: 2592000 },
  },
});
