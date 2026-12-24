import crypto from 'crypto';
import { env } from '../config/env';
import { logger } from './logger';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const TOTP_STEP_SECONDS = 30;
const TOTP_DIGITS = 6;
const RECOVERY_CODE_COUNT = 10;
const ALGORITHM = 'aes-256-gcm';
const DEV_FALLBACK_KEY = 'dev-only-2fa-encryption-key-do-not-use-in-prod';
let warnedDevFallback = false;

function resolveEncryptionKey(): Buffer {
  const raw = process.env.TWO_FACTOR_ENCRYPTION_KEY || process.env.AI_ENCRYPTION_KEY;
  if (!raw && env.isProduction()) {
    throw new Error('Missing required environment variable: TWO_FACTOR_ENCRYPTION_KEY');
  }
  if (!raw && !warnedDevFallback) {
    warnedDevFallback = true;
    logger.warn('TWO_FACTOR_ENCRYPTION_KEY is not set; using fixed development fallback key');
  }
  const secret = raw || DEV_FALLBACK_KEY;
  return Buffer.byteLength(secret, 'utf8') === 32
    ? Buffer.from(secret, 'utf8')
    : crypto.createHash('sha256').update(secret).digest();
}

export function base32Encode(buffer: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = '';

  for (let i = 0; i < buffer.length; i += 1) {
    value = (value << 8) | buffer[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }

  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }

  return output;
}

export function base32Decode(input: string): Buffer {
  const cleaned = input.toUpperCase().replace(/[\s=-]/g, '');
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];

  for (let i = 0; i < cleaned.length; i += 1) {
    const idx = BASE32_ALPHABET.indexOf(cleaned[i]);
    if (idx === -1) {
      throw new Error('Invalid Base32 character in TOTP secret');
    }
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }

  return Buffer.from(bytes);
}

export function generateTotpSecret(byteLength = 20): string {
  return base32Encode(crypto.randomBytes(byteLength));
}

export function getTotpCounter(timestampMs = Date.now(), stepSeconds = TOTP_STEP_SECONDS): number {
  return Math.floor(timestampMs / 1000 / stepSeconds);
}

export function generateTotpCode(
  secretBase32: string,
  counter: number = getTotpCounter(),
  digits = TOTP_DIGITS
): string {
  const key = base32Decode(secretBase32);
  const counterBuf = Buffer.alloc(8);
  let remaining = counter;
  for (let i = 7; i >= 0; i -= 1) {
    counterBuf[i] = remaining & 0xff;
    remaining = Math.floor(remaining / 256);
  }

  const hmac = crypto.createHmac('sha1', key).update(counterBuf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code =
    (((hmac[offset] & 0x7f) << 24) |
      ((hmac[offset + 1] & 0xff) << 16) |
      ((hmac[offset + 2] & 0xff) << 8) |
      (hmac[offset + 3] & 0xff)) %
    10 ** digits;

  return String(code).padStart(digits, '0');
}

function safeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyTotpCode(
  secretBase32: string,
  inputCode: string,
  options?: { timestampMs?: number; window?: number; digits?: number }
): { valid: boolean; matchedStep: number | null } {
  const normalized = inputCode.replace(/\s+/g, '');
  const digits = options?.digits ?? TOTP_DIGITS;
  if (!new RegExp(`^\\d{${digits}}$`).test(normalized)) {
    return { valid: false, matchedStep: null };
  }

  const window = options?.window ?? 1;
  const currentStep = getTotpCounter(options?.timestampMs ?? Date.now());

  for (let delta = -window; delta <= window; delta += 1) {
    const step = currentStep + delta;
    if (step < 0) continue;
    const expected = generateTotpCode(secretBase32, step, digits);
    if (safeEqualStrings(normalized, expected)) {
      return { valid: true, matchedStep: step };
    }
  }

  return { valid: false, matchedStep: null };
}

export function buildOtpAuthUri(params: {
  secret: string;
  accountName: string;
  issuer?: string;
}): string {
  const issuer = params.issuer || 'KES Shroff LMS';
  const label = `${encodeURIComponent(issuer)}:${encodeURIComponent(params.accountName)}`;
  const query = new URLSearchParams({
    secret: params.secret,
    issuer,
    algorithm: 'SHA1',
    digits: String(TOTP_DIGITS),
    period: String(TOTP_STEP_SECONDS),
  });
  return `otpauth://totp/${label}?${query.toString()}`;
}

export function encryptTotpSecret(secret: string): string {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGORITHM, resolveEncryptionKey(), iv);
  let encrypted = cipher.update(secret, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag().toString('hex');
  return `${iv.toString('hex')}:${authTag}:${encrypted}`;
}

export function decryptTotpSecret(payload: string): string {
  const parts = payload.split(':');
  if (parts.length !== 3) {
    throw new Error('Invalid encrypted 2FA secret format');
  }
  const [ivHex, authTagHex, data] = parts;
  const decipher = crypto.createDecipheriv(
    ALGORITHM,
    resolveEncryptionKey(),
    Buffer.from(ivHex, 'hex')
  );
  decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));
  let decrypted = decipher.update(data, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

const RECOVERY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateRecoveryCodes(count = RECOVERY_CODE_COUNT): {
  plainCodes: string[];
  hashedCodes: string[];
} {
  const plainCodes: string[] = [];
  const hashedCodes: string[] = [];

  for (let i = 0; i < count; i += 1) {
    const bytes = crypto.randomBytes(8);
    let raw = '';
    for (let j = 0; j < 8; j += 1) {
      raw += RECOVERY_ALPHABET[bytes[j] % RECOVERY_ALPHABET.length];
    }
    const formatted = `${raw.slice(0, 4)}-${raw.slice(4)}`;
    plainCodes.push(formatted);
    hashedCodes.push(hashRecoveryCode(formatted));
  }

  return { plainCodes, hashedCodes };
}

export function normalizeRecoveryCode(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function hashRecoveryCode(code: string): string {
  return crypto.createHash('sha256').update(normalizeRecoveryCode(code)).digest('hex');
}

export function consumeRecoveryCode(
  inputCode: string,
  hashedCodes: string[]
): { valid: boolean; remainingHashes: string[] } {
  const normalized = normalizeRecoveryCode(inputCode);
  if (normalized.length !== 8) {
    return { valid: false, remainingHashes: hashedCodes };
  }

  const candidateHash = crypto.createHash('sha256').update(normalized).digest('hex');
  let matchedIndex = -1;

  for (let i = 0; i < hashedCodes.length; i += 1) {
    if (safeEqualStrings(candidateHash, hashedCodes[i])) {
      matchedIndex = i;
    }
  }

  if (matchedIndex === -1) {
    return { valid: false, remainingHashes: hashedCodes };
  }

  const remainingHashes = hashedCodes.filter((_, idx) => idx !== matchedIndex);
  return { valid: true, remainingHashes };
}
