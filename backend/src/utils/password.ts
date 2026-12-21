import { hash, verify, Algorithm } from '@node-rs/argon2';

const COMMON_PASSWORDS = new Set([
  'password', 'password123', '123456', '12345678', '123456789',
  'qwerty', 'qwerty123', 'admin', 'admin123', 'letmein',
  'welcome', 'welcome123', 'monkey', 'dragon', 'master',
  'abc123', '123123', 'pass123', 'passw0rd', 'p@ssw0rd',
  'student', 'teacher', 'kes123', 'kesshroff', 'college',
  'default', 'changeme', 'test', 'test123', 'temp123',
]);

export async function hashPassword(password: string): Promise<string> {
  return hash(password, {
    algorithm: Algorithm.Argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });
}

export async function comparePassword(password: string, passwordHash: string): Promise<boolean> {
  try {
    return await verify(passwordHash, password);
  } catch {
    return false;
  }
}

export interface PasswordValidationResult {
  valid: boolean;
  message?: string;
}

export function validatePassword(password: string, username?: string): PasswordValidationResult {
  if (password.length > 128) {
    return { valid: false, message: 'Password must not exceed 128 characters' };
  }

  if (password.length < 8) {
    return { valid: false, message: 'Password must be at least 8 characters' };
  }

  if (!/[A-Z]/.test(password)) {
    return { valid: false, message: 'Password must contain an uppercase letter' };
  }

  if (!/[a-z]/.test(password)) {
    return { valid: false, message: 'Password must contain a lowercase letter' };
  }

  if (!/[0-9]/.test(password)) {
    return { valid: false, message: 'Password must contain a number' };
  }

  if (!/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password)) {
    return { valid: false, message: 'Password must contain a special character' };
  }

  const lowerPassword = password.toLowerCase();
  if (COMMON_PASSWORDS.has(lowerPassword)) {
    return { valid: false, message: 'This password is too common. Please choose a stronger password' };
  }

  if (username && lowerPassword.includes(username.toLowerCase())) {
    return { valid: false, message: 'Password must not contain your username' };
  }

  return { valid: true };
}

export async function checkPasswordHistory(
  newPassword: string,
  previousHashes: string[]
): Promise<boolean> {
  for (const hash of previousHashes) {
    const match = await comparePassword(newPassword, hash);
    if (match) return false;
  }
  return true;
}
