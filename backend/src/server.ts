import app from './app';
import { env } from './config/env';
import { connectDatabase, disconnectDatabase } from './config/database';
import { closeRedis } from './config/redis';
import { logger } from './utils/logger';
import { closeAllQueues } from './queues';
import './workers/registry';

async function start(): Promise<void> {
  try {
    await connectDatabase();

    app.listen(env.port, () => {
      logger.info(`KES LMS API server started on port ${env.port}`);
      logger.info(`Environment: ${env.nodeEnv}`);
      logger.info(`API Prefix: ${env.apiPrefix}`);
    });
  } catch (error) {
    logger.error('Failed to start server', { error });
    process.exit(1);
  }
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
