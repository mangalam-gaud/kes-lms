import { Router, Request, Response } from 'express';
import fs from 'fs/promises';
import path from 'path';
import { prisma } from '../config/database';
import { env } from '../config/env';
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
    res.json(successResponse({ status: 'degraded', mode: 'in-memory' }));
  } catch (error) {
    res.status(HTTP_STATUS.SERVICE_UNAVAILABLE).json(
      errorResponse('Redis connection failed')
    );
  }
});

router.get('/storage', async (_req: Request, res: Response) => {
  try {
    const uploadDir = path.resolve(env.uploadPath);
    await fs.mkdir(uploadDir, { recursive: true });
    await fs.access(uploadDir, fs.constants.R_OK | fs.constants.W_OK);
    res.json(successResponse({ status: 'healthy', path: uploadDir }));
  } catch {
    res.status(HTTP_STATUS.SERVICE_UNAVAILABLE).json(
      errorResponse('Upload storage is not readable/writable')
    );
  }
});

router.get('/queues', (_req: Request, res: Response) => {
  res.json(successResponse({ status: 'healthy', mode: 'inline' }));
});

export default router;
