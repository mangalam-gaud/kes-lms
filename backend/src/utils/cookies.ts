import type { Request, Response } from 'express';
import { env } from '../config/env';

export function isHttpsRequest(req: Request): boolean {
  const proto = (req.get('x-forwarded-proto') || '').split(',')[0]?.trim().toLowerCase();
  if (proto === 'https') return true;
  if (req.secure) return true;
  const origin = req.get('origin') || '';
  if (origin.startsWith('https://')) return true;
  return env.isProduction();
}

interface CookieOpts {
  httpOnly?: boolean;
  maxAgeMs?: number;
  path?: string;
}

function serializeCookie(
  name: string,
  value: string,
  req: Request,
  options: CookieOpts = {}
): string {
  const path = options.path ?? '/';
  const https = isHttpsRequest(req);
  const parts = [`${name}=${encodeURIComponent(value)}`, `Path=${path}`];

  if (typeof options.maxAgeMs === 'number') {
    const seconds = Math.max(0, Math.floor(options.maxAgeMs / 1000));
    parts.push(`Max-Age=${seconds}`);
    const expires = seconds === 0 ? new Date(0) : new Date(Date.now() + options.maxAgeMs);
    parts.push(`Expires=${expires.toUTCString()}`);
  }

  if (options.httpOnly !== false) {
    parts.push('HttpOnly');
  }

  if (https) {
    // Required for HTTPS cross-site/iframe previews (CHIPS partitioned cookies)
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }

  return parts.join('; ');
}

export function setSessionCookie(
  res: Response,
  req: Request,
  name: string,
  value: string,
  options: CookieOpts = {}
): void {
  res.append('Set-Cookie', serializeCookie(name, value, req, options));
}

export function clearSessionCookie(
  res: Response,
  req: Request,
  name: string,
  options: Pick<CookieOpts, 'httpOnly' | 'path'> = {}
): void {
  res.append(
    'Set-Cookie',
    serializeCookie(name, '', req, {
      httpOnly: options.httpOnly,
      path: options.path,
      maxAgeMs: 0,
    })
  );
}
