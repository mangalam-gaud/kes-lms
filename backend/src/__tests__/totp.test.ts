import {
  base32Decode,
  base32Encode,
  buildOtpAuthUri,
  consumeRecoveryCode,
  decryptTotpSecret,
  encryptTotpSecret,
  generateRecoveryCodes,
  generateTotpCode,
  generateTotpSecret,
  verifyTotpCode,
} from '../utils/totp';

describe('TOTP & 2FA utilities', () => {
  it('round-trips Base32 encoding and decoding cleanly', () => {
    const raw = Buffer.from('12345678901234567890', 'ascii');
    const encoded = base32Encode(raw);
    expect(encoded).toBe('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ');
    expect(base32Decode(encoded).toString('ascii')).toBe('12345678901234567890');
  });

  it('matches the official RFC 6238 SHA-1 test vector', () => {
    const secret = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';
    // T = 59s -> counter = 1 -> RFC 6238 8-digit 94287082 -> 6-digit 287082
    const code = generateTotpCode(secret, 1, 6);
    expect(code).toBe('287082');
    const check = verifyTotpCode(secret, '287082', { timestampMs: 59_000, window: 0 });
    expect(check).toEqual({ valid: true, matchedStep: 1 });
  });

  it('accepts codes within ±1 time-step window and rejects invalid codes', () => {
    const secret = generateTotpSecret();
    const nowMs = 1_700_000_000_000;
    const step = Math.floor(nowMs / 1000 / 30);
    const prevCode = generateTotpCode(secret, step - 1);
    const nextCode = generateTotpCode(secret, step + 1);
    const staleCode = generateTotpCode(secret, step - 3);

    expect(verifyTotpCode(secret, prevCode, { timestampMs: nowMs, window: 1 }).valid).toBe(true);
    expect(verifyTotpCode(secret, nextCode, { timestampMs: nowMs, window: 1 }).valid).toBe(true);
    expect(verifyTotpCode(secret, staleCode, { timestampMs: nowMs, window: 1 }).valid).toBe(false);
    expect(verifyTotpCode(secret, 'abcdef', { timestampMs: nowMs, window: 1 }).valid).toBe(false);
  });

  it('builds a valid otpauth URI for authenticator apps', () => {
    const uri = buildOtpAuthUri({
      secret: 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ',
      accountName: 'student@kesshroffcollege.edu',
      issuer: 'KES Shroff LMS',
    });
    expect(uri).toContain('otpauth://totp/');
    expect(uri).toContain('secret=GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ');
    expect(uri).toContain('digits=6');
    expect(uri).toContain('period=30');
  });

  it('encrypts and decrypts TOTP secrets with AES-256-GCM and rejects tampering', () => {
    const secret = generateTotpSecret();
    const encrypted = encryptTotpSecret(secret);
    expect(encrypted).not.toContain(secret);
    expect(decryptTotpSecret(encrypted)).toBe(secret);

    const parts = encrypted.split(':');
    parts[2] = parts[2].slice(0, -1) + (parts[2].endsWith('0') ? '1' : '0');
    expect(() => decryptTotpSecret(parts.join(':'))).toThrow();
  });

  it('generates and consumes single-use hashed recovery codes', () => {
    const { plainCodes, hashedCodes } = generateRecoveryCodes(10);
    expect(plainCodes).toHaveLength(10);
    expect(hashedCodes).toHaveLength(10);
    expect(plainCodes[0]).toMatch(/^[A-Z0-9]{4}-[A-Z0-9]{4}$/);

    const first = consumeRecoveryCode(plainCodes[0].toLowerCase(), hashedCodes);
    expect(first.valid).toBe(true);
    expect(first.remainingHashes).toHaveLength(9);

    // Same code cannot be reused
    const second = consumeRecoveryCode(plainCodes[0], first.remainingHashes);
    expect(second.valid).toBe(false);
    expect(second.remainingHashes).toHaveLength(9);
  });
});
