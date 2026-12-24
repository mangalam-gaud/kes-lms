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

function createInMemoryRedis(reason = 'Redis URL not active — using in-memory store with TTL enforcement (dev/test only)'): RedisLike {
  logger.warn(reason);
  if (!cleanupTimer) {
    cleanupTimer = setInterval(sweepExpired, 60_000);
    cleanupTimer.unref?.();
  }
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

function createDevFallbackRedis(url: string): RedisLike {
  let fallback: RedisLike | null = null;
  let real: Redis | null = new Redis(url, {
    maxRetriesPerRequest: 1,
    enableReadyCheck: false,
    enableOfflineQueue: false,
    connectTimeout: 500,
    lazyConnect: true,
    retryStrategy: () => null,
  });

  const switchToMemory = (): RedisLike => {
    if (!fallback) {
      if (real) {
        const toClose = real;
        real = null;
        toClose.removeAllListeners('error');
        toClose.on('error', () => {
          // Ignore late socket errors after switching to in-memory fallback
        });
        toClose.disconnect();
      }
      fallback = createInMemoryRedis(
        'Redis unreachable — falling back to in-memory store with TTL enforcement (dev only)'
      );
      client = fallback;
    }
    return fallback;
  };

  real.on('error', () => {
    switchToMemory();
  });

  const run = async <T>(op: (r: Redis) => Promise<T>, memOp: (m: RedisLike) => Promise<T>): Promise<T> => {
    if (fallback || !real) {
      return memOp(fallback ?? switchToMemory());
    }
    try {
      if (real.status === 'wait') {
        await real.connect();
      }
      return await op(real);
    } catch {
      return memOp(switchToMemory());
    }
  };

  return {
    get: (k) => run((r) => r.get(k), (m) => m.get(k)),
    set: (k, v) => run((r) => r.set(k, v), (m) => m.set(k, v)),
    setex: (k, ttlSeconds, v) => run((r) => r.setex(k, ttlSeconds, v), (m) => m.setex(k, ttlSeconds, v)),
    del: (k) => run((r) => r.del(k), (m) => m.del(k)),
    incr: (k) => run((r) => r.incr(k), (m) => m.incr(k)),
    ping: () => run((r) => r.ping(), (m) => m.ping()),
    quit: async () => {
      if (real) {
        const toClose = real;
        real = null;
        toClose.disconnect();
      }
      if (fallback) {
        await fallback.quit();
      }
      return 'OK';
    },
  };
}

export function getRedis(): RedisLike {
  if (!client) {
    const rawUrl = process.env.REDIS_URL?.trim();
    const shouldUseRealRedis = env.nodeEnv !== 'test' && Boolean(rawUrl);

    if (shouldUseRealRedis && env.nodeEnv === 'production') {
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
    } else if (shouldUseRealRedis && rawUrl) {
      client = createDevFallbackRedis(rawUrl);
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
