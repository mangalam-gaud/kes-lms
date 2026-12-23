import { PrismaClient } from '@prisma/client';
import { env } from './env';
import { logger } from '../utils/logger';

function normalizeDatabaseUrl(rawUrl: string): string {
  if (!rawUrl) return rawUrl;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.hostname.includes('-pooler')) {
      // Avoid forcing Prisma legacy pgbouncer=true on Neon poolers: Neon PgBouncer supports
      // protocol-level prepared statements, whereas pgbouncer=true multiplies every query into
      // extra cross-region BEGIN/DEALLOCATE round-trips (~5x slower).
      if (!parsed.searchParams.has('connect_timeout')) {
        parsed.searchParams.set('connect_timeout', '15');
      }
      if (!parsed.searchParams.has('pool_timeout')) {
        parsed.searchParams.set('pool_timeout', '20');
      }
      if (!parsed.searchParams.has('connection_limit')) {
        parsed.searchParams.set('connection_limit', '10');
      }
      return parsed.toString();
    }
    if (parsed.hostname.includes('neon.tech') && !parsed.searchParams.has('connect_timeout')) {
      parsed.searchParams.set('connect_timeout', '15');
      return parsed.toString();
    }
    return rawUrl;
  } catch {
    return rawUrl;
  }
}

const resolvedDatabaseUrl = normalizeDatabaseUrl(env.databaseUrl);

export const prisma = new PrismaClient({
  datasources: resolvedDatabaseUrl ? { db: { url: resolvedDatabaseUrl } } : undefined,
  log: [
    { level: 'error', emit: 'event' },
    { level: 'warn', emit: 'event' },
  ],
});

prisma.$on('error', (event) => {
  const message = event.message || '';
  if (message.includes('Error { kind: Closed') || message.includes('kind: Closed')) {
    logger.warn('PostgreSQL idle connection closed by pooler; Prisma will reconnect automatically');
    return;
  }
  logger.error('Prisma database error', { message });
});

prisma.$on('warn', (event) => {
  logger.warn('Prisma database warning', { message: event.message });
});

export async function connectDatabase(maxAttempts = 3): Promise<void> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      await prisma.$connect();
      await prisma.$queryRaw`SELECT 1`;
      logger.info('Connected to Neon PostgreSQL');
      return;
    } catch (error) {
      lastError = error;
      if (attempt < maxAttempts) {
        logger.warn(`Database connection attempt ${attempt} failed; retrying...`);
        await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
      }
    }
  }
  logger.error('Database connection failed', { error: lastError });
  throw lastError;
}

export async function disconnectDatabase(): Promise<void> {
  await prisma.$disconnect();
  logger.info('Disconnected from Neon PostgreSQL');
}
