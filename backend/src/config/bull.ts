import Redis from 'ioredis';
import { env } from './env';

export function createBullConnection(): any {
  return new Redis(env.redisUrl, {
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
  });
}
