import Redis from 'ioredis';
import { env } from './env';
import { logger } from '../utils/logger';

export interface RedisLike {
  get: (k: string) => Promise<string | null>;
  set: (k: string, v: string) => Promise<'OK' | string | null>;
  setex: (k: string, ttlSeconds: number, v: string) => Promise<'OK' | string | null>;
  del: (k: string) => Promise<number>;
  incr: (k: string) => Promise<number>;
  ping: () => Promise<string>;
  quit: () => Promise<'OK' | string>;
}

interface StoredEntry {
  value: string;
  expiresAt?: number;
}

const memoryStore = new Map<string, StoredEntry>();
let client: RedisLike | null = null;
let cleanupTimer: ReturnType<typeof setInterval> | null = null;

function readEntry(k: string): StoredEntry | null {
  const entry = memoryStore.get(k);
  if (!entry) return null;
  if (entry.expiresAt !== undefined && Date.now() >= entry.expiresAt) {
    memoryStore.delete(k);
    return null;
  }
  return entry;
}

function sweepExpired(): void {
  const now = Date.now();
  for (const [k, entry] of memoryStore.entries()) {
    if (entry.expiresAt !== undefined && now >= entry.expiresAt) {
      memoryStore.delete(k);
    }
  }
}

function createInMemoryRedis(): RedisLike {
  logger.warn('Redis URL not active — using in-memory store with TTL enforcement (dev/test only)');
  cleanupTimer = setInterval(sweepExpired, 60_000);
  cleanupTimer.unref?.();
  return {
    get: async (k) => readEntry(k)?.value ?? null,
    set: async (k, v) => {
      memoryStore.set(k, { value: v });
      return 'OK';
    },
    setex: async (k, ttlSeconds, v) => {
      memoryStore.set(k, { value: v, expiresAt: Date.now() + ttlSeconds * 1000 });
      return 'OK';
    },
    del: async (k) => (memoryStore.delete(k) ? 1 : 0),
    incr: async (k) => {
      const current = readEntry(k);
      const n = parseInt(current?.value || '0', 10) + 1;
      memoryStore.set(k, { value: String(n), expiresAt: current?.expiresAt });
      return n;
    },
    ping: async () => 'PONG',
    quit: async () => 'OK',
  };
}

export function getRedis(): RedisLike {
  if (!client) {
    const shouldUseRealRedis =
      env.nodeEnv !== 'test' && Boolean(process.env.REDIS_URL?.trim());

    if (shouldUseRealRedis) {
      const real = new Redis(env.redisUrl, {
        maxRetriesPerRequest: 3,
        enableReadyCheck: true,
        lazyConnect: true,
      });
      real.on('error', (err) => {
        logger.error('Redis connection error', { error: err.message });
      });
      client = real;
      logger.info('Connected Redis client configured');
    } else {
      client = createInMemoryRedis();
    }
  }
  return client;
}

export async function closeRedis(): Promise<void> {
  if (cleanupTimer) {
    clearInterval(cleanupTimer);
    cleanupTimer = null;
  }
  if (client) {
    await client.quit();
    client = null;
    memoryStore.clear();
  }
}
