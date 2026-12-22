import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { env } from '../config/env';
import { getRedis } from '../config/redis';
import { errorResponse } from '../dto/response.dto';
import { HTTP_STATUS } from '../constants/statusCodes';
const CSRF_TOKEN_EXPIRY = 60 * 60;
const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: env.isProduction(),
  sameSite: 'lax' as const,
  path: '/',
};

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function getOrCreateSessionId(req: Request, res: Response): string {
  const existing = req.cookies?.sessionId || req.user?.id || req.cookies?.['csrf-sid'];
  if (existing) return existing;
  const generated = crypto.randomBytes(16).toString('hex');
  res.cookie('csrf-sid', generated, COOKIE_OPTIONS);
  return generated;
}

export async function generateCsrfToken(req: Request, res: Response): Promise<void> {
  const token = crypto.randomBytes(32).toString('hex');
  const redis = getRedis();
  const sessionId = getOrCreateSessionId(req, res);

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

  if (!safeEqual(headerToken, cookieToken)) {
    res.status(HTTP_STATUS.FORBIDDEN).json(
      errorResponse('CSRF token mismatch', undefined, HTTP_STATUS.FORBIDDEN)
    );
    return;
  }

  const redis = getRedis();
  const sessionId = req.cookies?.sessionId || req.user?.id || req.cookies?.['csrf-sid'];
  const storedToken = sessionId ? await redis.get(`csrf:${sessionId}`) : null;

  if (!storedToken || !safeEqual(storedToken, headerToken)) {
    res.status(HTTP_STATUS.FORBIDDEN).json(
      errorResponse('CSRF token invalid or expired', undefined, HTTP_STATUS.FORBIDDEN)
    );
    return;
  }

  next();
}
