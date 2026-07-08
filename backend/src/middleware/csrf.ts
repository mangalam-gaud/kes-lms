import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { getRedis } from '../config/redis';
import { errorResponse } from '../dto/response.dto';
import { HTTP_STATUS } from '../constants/statusCodes';
const CSRF_TOKEN_EXPIRY = 60 * 60;
const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: 'lax' as const,
  path: '/',
};

export async function generateCsrfToken(req: Request, res: Response): Promise<void> {
  const token = crypto.randomBytes(32).toString('hex');
  const redis = getRedis();
  const sessionId = req.cookies?.sessionId || req.user?.id || 'anonymous';

  await redis.setex(`csrf:${sessionId}`, CSRF_TOKEN_EXPIRY, token);

  res.cookie('csrf-token', token, {
    ...COOKIE_OPTIONS,
    httpOnly: false,
    sameSite: 'lax',
  });

  res.json({ csrfToken: token });
}

export async function validateCsrfToken(req: Request, res: Response, next: NextFunction): Promise<void> {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    next();
    return;
  }

  const headerToken = req.headers['x-csrf-token'] as string;
  const cookieToken = req.cookies?.['csrf-token'];

  if (!headerToken || !cookieToken) {
    res.status(HTTP_STATUS.FORBIDDEN).json(
      errorResponse('CSRF token missing', undefined, HTTP_STATUS.FORBIDDEN)
    );
    return;
  }

  if (headerToken !== cookieToken) {
    res.status(HTTP_STATUS.FORBIDDEN).json(
      errorResponse('CSRF token mismatch', undefined, HTTP_STATUS.FORBIDDEN)
    );
    return;
  }

  const redis = getRedis();
  const sessionId = req.cookies?.sessionId || req.user?.id || 'anonymous';
  const storedToken = await redis.get(`csrf:${sessionId}`);

  if (!storedToken || storedToken !== headerToken) {
    res.status(HTTP_STATUS.FORBIDDEN).json(
      errorResponse('CSRF token invalid or expired', undefined, HTTP_STATUS.FORBIDDEN)
    );
    return;
  }

  next();
}
