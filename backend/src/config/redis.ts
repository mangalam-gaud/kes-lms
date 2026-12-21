import { logger } from '../utils/logger';

// MOCKED — in-memory, data lost on container sleep
interface MockRedisClient {
  get: (k: string) => Promise<string | null>;
  set: (k: string, v: string) => Promise<'OK'>;
  setex: (k: string, ttlSeconds: number, v: string) => Promise<'OK'>;
  del: (k: string) => Promise<number>;
  incr: (k: string) => Promise<number>;
  ping: () => Promise<'PONG'>;
  quit: () => Promise<'OK'>;
}

const store = new Map<string, string>();
let redis: MockRedisClient | null = null;

export function getRedis(): MockRedisClient {
  if (!redis) {
    logger.warn('[AI Studio] Redis not available — using in-memory mock');
    redis = {
      get: async (k: string) => store.get(k) ?? null,
      set: async (k: string, v: string) => {
        store.set(k, v);
        return 'OK';
      },
      setex: async (k: string, _ttlSeconds: number, v: string) => {
        store.set(k, v);
        return 'OK';
      },
      del: async (k: string) => (store.delete(k) ? 1 : 0),
      incr: async (k: string) => {
        const n = parseInt(store.get(k) || '0', 10) + 1;
        store.set(k, String(n));
        return n;
      },
      ping: async () => 'PONG',
      quit: async () => 'OK',
    };
  }
  return redis;
}

export async function closeRedis(): Promise<void> {
  if (redis) {
    await redis.quit();
    redis = null;
    logger.info('Redis mock cleared');
  }
}
