import crypto from 'crypto';
import { env } from '../../config/env';
import { logger } from '../../utils/logger';

const ALGORITHM = 'aes-256-gcm';
const DEV_FALLBACK_KEY = 'dev-only-ai-encryption-key-do-not-use-in-prod';
let warnedDevFallback = false;

function resolveKey(): Buffer {
  const key = process.env.AI_ENCRYPTION_KEY;
  if (!key && env.isProduction()) {
    throw new Error('Missing required environment variable: AI_ENCRYPTION_KEY');
  }
  if (!key && !warnedDevFallback) {
    warnedDevFallback = true;
    logger.warn('AI_ENCRYPTION_KEY is not set; using fixed development fallback key');
  }
  const raw = key || DEV_FALLBACK_KEY;
  // Guarantee a 32-byte key regardless of env string length
  return Buffer.byteLength(raw, 'utf8') === 32
    ? Buffer.from(raw, 'utf8')
    : crypto.createHash('sha256').update(raw).digest();
}

export function encryptApiKey(text: string): string {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGORITHM, resolveKey(), iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag().toString('hex');
  return `${iv.toString('hex')}:${authTag}:${encrypted}`;
}

export function decryptApiKey(encrypted: string): string {
  const parts = encrypted.split(':');
  if (parts.length !== 3) throw new Error('Invalid encrypted key format');
  const [ivHex, authTagHex, data] = parts;
  const decipher = crypto.createDecipheriv(ALGORITHM, resolveKey(), Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));
  let decrypted = decipher.update(data, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

export function maskApiKey(key: string): string {
  if (!key) return '****';
  if (key.length <= 8) return `${key.slice(0, 3)}****`;
  return `${key.slice(0, 4)}****${key.slice(-4)}`;
}

export function safeMaskEncrypted(encrypted: string): string {
  try {
    return maskApiKey(decryptApiKey(encrypted));
  } catch {
    return '****';
  }
}
