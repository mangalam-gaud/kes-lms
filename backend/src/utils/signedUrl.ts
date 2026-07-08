import crypto from 'crypto';
import { env } from '../config/env';

const SIGNED_URL_SECRET = env.jwtAccessSecret || 'signed-url-secret';
const DEFAULT_EXPIRY_SECONDS = 15 * 60;

export interface SignedUrlPayload {
  path: string;
  userId: string;
  expiresAt: number;
}

export function generateSignedUrl(filePath: string, userId: string, expirySeconds: number = DEFAULT_EXPIRY_SECONDS): string {
  const expiresAt = Math.floor(Date.now() / 1000) + expirySeconds;
  const payload = `${filePath}:${userId}:${expiresAt}`;
  const signature = crypto.createHmac('sha256', SIGNED_URL_SECRET).update(payload).digest('hex').substring(0, 16);
  const encoded = Buffer.from(JSON.stringify({ p: filePath, u: userId, e: expiresAt, s: signature })).toString('base64url');
  return `/api/v1/recordings/play/${encoded}`;
}

export function validateSignedUrl(token: string): { valid: boolean; filePath?: string; userId?: string } {
  try {
    const decoded = JSON.parse(Buffer.from(token, 'base64url').toString());
    const { p: filePath, u: userId, e: expiresAt, s: signature } = decoded;

    if (Date.now() / 1000 > expiresAt) {
      return { valid: false };
    }

    const payload = `${filePath}:${userId}:${expiresAt}`;
    const expectedSignature = crypto.createHmac('sha256', SIGNED_URL_SECRET).update(payload).digest('hex').substring(0, 16);

    if (signature !== expectedSignature) {
      return { valid: false };
    }

    return { valid: true, filePath, userId };
  } catch {
    return { valid: false };
  }
}
