import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { getRedis } from '../config/redis';
import { errorResponse } from '../dto/response.dto';
import { HTTP_STATUS } from '../constants/statusCodes';
import { setSessionCookie } from '../utils/cookies';

const CSRF_TOKEN_EXPIRY = 60 * 60 * 24;

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function getOrCreateCsrfSessionId(req: Request, res: Response): string {
  // Always key off the dedicated csrf-sid cookie so auth transitions (pre-login -> post-login)
  // never orphan an issued CSRF token.
  const existing = req.cookies?.['csrf-sid'];
  if (existing && typeof existing === 'string') return existing;
  const generated = crypto.randomBytes(16).toString('hex');
  setSessionCookie(res, req, 'csrf-sid', generated, {
    httpOnly: true,
    maxAgeMs: CSRF_TOKEN_EXPIRY * 1000,
  });
  return generated;
}

export async function issueCsrfToken(req: Request, res: Response): Promise<string> {
  const token = crypto.randomBytes(32).toString('hex');
  const redis = getRedis();
  const sessionId = getOrCreateCsrfSessionId(req, res);

  await redis.setex(`csrf:${sessionId}`, CSRF_TOKEN_EXPIRY, token);

  setSessionCookie(res, req, 'csrf-token', token, {
    httpOnly: false,
    maxAgeMs: CSRF_TOKEN_EXPIRY * 1000,
  });

  return token;
}

export async function generateCsrfToken(req: Request, res: Response): Promise<void> {
  const token = await issueCsrfToken(req, res);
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
  const sessionId = req.cookies?.['csrf-sid'];
  const storedToken = sessionId ? await redis.get(`csrf:${sessionId}`) : null;

  if (!storedToken || !safeEqual(storedToken, headerToken)) {
    res.status(HTTP_STATUS.FORBIDDEN).json(
      errorResponse('CSRF token invalid or expired', undefined, HTTP_STATUS.FORBIDDEN)
    );
    return;
  }

  next();
}
