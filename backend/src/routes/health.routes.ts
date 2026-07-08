import { Router, Request, Response } from 'express';
import { prisma } from '../config/database';
import { getRedis } from '../config/redis';
import { successResponse, errorResponse } from '../dto/response.dto';
import { HTTP_STATUS } from '../constants/statusCodes';

const router = Router();

router.get('/', (_req: Request, res: Response) => {
  res.json(successResponse({
    status: 'healthy',
    uptime: process.uptime(),
    memoryUsage: process.memoryUsage(),
  }));
});

router.get('/database', async (_req: Request, res: Response) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json(successResponse({ status: 'connected' }));
  } catch (error) {
    res.status(HTTP_STATUS.SERVICE_UNAVAILABLE).json(
      errorResponse('Database connection failed')
    );
  }
});

router.get('/redis', async (_req: Request, res: Response) => {
  try {
    const redis = getRedis();
    await redis.ping();
    res.json(successResponse({ status: 'connected' }));
  } catch (error) {
    res.status(HTTP_STATUS.SERVICE_UNAVAILABLE).json(
      errorResponse('Redis connection failed')
    );
  }
});

router.get('/storage', (_req: Request, res: Response) => {
  res.json(successResponse({ status: 'healthy', message: 'Storage check not fully implemented' }));
});

router.get('/queues', (_req: Request, res: Response) => {
  res.json(successResponse({ status: 'healthy', message: 'Queue health check endpoint' }));
});

export default router;
