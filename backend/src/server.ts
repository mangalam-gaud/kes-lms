import http from 'http';
import app from './app';
import { env } from './config/env';
import { connectDatabase, disconnectDatabase } from './config/database';
import { closeRedis } from './config/redis';
import { logger } from './utils/logger';
import { closeAllQueues } from './queues';
import { setupClassroomWebSocket } from './modules/classroom/ws';
import './workers/registry';

async function start(): Promise<void> {
  const server = http.createServer(app);
  setupClassroomWebSocket(server);

  server.listen(env.port, '0.0.0.0', () => {
    logger.info(`KES LMS API server started on port ${env.port}`);
    logger.info(`Environment: ${env.nodeEnv}`);
    logger.info(`API Prefix: ${env.apiPrefix}`);
  });

  connectDatabase(5).catch((error) => {
    logger.warn('Initial database warm-up failed; Prisma will reconnect on demand', { error });
  });
}

process.on('SIGINT', async () => {
  logger.info('Shutting down gracefully...');
  await disconnectDatabase();
  await closeAllQueues();
  await closeRedis();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down...');
  await disconnectDatabase();
  await closeAllQueues();
  await closeRedis();
  process.exit(0);
});

start();

export default app;
