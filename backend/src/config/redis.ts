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

interface StoredEntry {
  value: string;
  expiresAt?: number;
}

const store = new Map<string, StoredEntry>();
let redis: MockRedisClient | null = null;
let cleanupTimer: ReturnType<typeof setInterval> | null = null;

function readEntry(k: string): StoredEntry | null {
  const entry = store.get(k);
  if (!entry) return null;
  if (entry.expiresAt !== undefined && Date.now() >= entry.expiresAt) {
    store.delete(k);
    return null;
  }
  return entry;
}

function sweepExpired(): void {
  const now = Date.now();
  for (const [k, entry] of store.entries()) {
    if (entry.expiresAt !== undefined && now >= entry.expiresAt) {
      store.delete(k);
    }
  }
}

export function getRedis(): MockRedisClient {
  if (!redis) {
    logger.warn('[AI Studio] Redis not available — using in-memory mock with TTL enforcement');
    cleanupTimer = setInterval(sweepExpired, 60_000);
    cleanupTimer.unref?.();
    redis = {
      get: async (k: string) => readEntry(k)?.value ?? null,
      set: async (k: string, v: string) => {
        store.set(k, { value: v });
        return 'OK';
      },
      setex: async (k: string, ttlSeconds: number, v: string) => {
        store.set(k, { value: v, expiresAt: Date.now() + ttlSeconds * 1000 });
        return 'OK';
      },
      del: async (k: string) => (store.delete(k) ? 1 : 0),
      incr: async (k: string) => {
        const current = readEntry(k);
        const n = parseInt(current?.value || '0', 10) + 1;
        store.set(k, { value: String(n), expiresAt: current?.expiresAt });
        return n;
      },
      ping: async () => 'PONG',
      quit: async () => 'OK',
    };
  }
  return redis;
}

export async function closeRedis(): Promise<void> {
  if (cleanupTimer) {
    clearInterval(cleanupTimer);
    cleanupTimer = null;
  }
  if (redis) {
    await redis.quit();
    redis = null;
    store.clear();
    logger.info('Redis mock cleared');
  }
}
