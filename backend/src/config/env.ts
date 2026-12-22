import dotenv from 'dotenv';
dotenv.config({ override: process.env.NODE_ENV !== 'production' });

function requireEnv(name: string, fallback: string): string {
  if (process.env.NODE_ENV === 'production' && !process.env[name]) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return process.env[name] || fallback;
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '5000', 10),
  apiPrefix: process.env.API_PREFIX || '/api/v1',

  databaseUrl: requireEnv('DATABASE_URL', ''),

  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',

  jwtAccessSecret: requireEnv('JWT_ACCESS_SECRET', 'dev-access-secret-change-in-production'),
  jwtRefreshSecret: requireEnv('JWT_REFRESH_SECRET', 'dev-refresh-secret-change-in-production'),
  jwtAccessExpiry: process.env.JWT_ACCESS_EXPIRY || '15m',
  jwtRefreshExpiry: process.env.JWT_REFRESH_EXPIRY || '7d',

  maxFailedLoginAttempts: parseInt(process.env.MAX_FAILED_LOGIN_ATTEMPTS || '5', 10),
  accountLockDurationMinutes: parseInt(process.env.ACCOUNT_LOCK_DURATION_MINUTES || '30', 10),
  maxRememberedDevices: parseInt(process.env.MAX_REMEMBERED_DEVICES || '3', 10),
  maxActiveSessions: parseInt(process.env.MAX_ACTIVE_SESSIONS || '1', 10),

  defaultStudentPassword: requireEnv('DEFAULT_STUDENT_PASSWORD', 'temp-student-password'),
  defaultTeacherPassword: requireEnv('DEFAULT_TEACHER_PASSWORD', 'temp-teacher-password'),

  smtpHost: process.env.SMTP_HOST || 'smtp.gmail.com',
  smtpPort: parseInt(process.env.SMTP_PORT || '587', 10),
  smtpUser: process.env.SMTP_USER || '',
  smtpPass: process.env.SMTP_PASS || '',
  emailFrom: process.env.EMAIL_FROM || 'noreply@kesshroffcollege.edu',

  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',

  cloudflareTurnstileSiteKey: process.env.CLOUDFLARE_TURNSTILE_SITE_KEY || '',
  cloudflareTurnstileSecretKey: process.env.CLOUDFLARE_TURNSTILE_SECRET_KEY || '',

  maxSavedAIProviders: parseInt(process.env.MAX_SAVED_AI_PROVIDERS || '30', 10),
  maxActiveAIProviders: parseInt(process.env.MAX_ACTIVE_AI_PROVIDERS || '20', 10),

  uploadPath: process.env.UPLOAD_PATH || '../uploads',
  maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '104857600', 10),

  recordingPath: process.env.RECORDING_PATH || '../uploads/recordings',
  recordingResolution: process.env.RECORDING_RESOLUTION || '360p',
  attendanceVideoThreshold: parseInt(process.env.ATTENDANCE_VIDEO_THRESHOLD || '60', 10),

  backupPath: process.env.BACKUP_PATH || '../backups',
  backupEncryptionKey: requireEnv('BACKUP_ENCRYPTION_KEY', ''),

  cookieSecret: requireEnv('COOKIE_SECRET', 'dev-cookie-secret-change-in-production'),
  cookieDomain: process.env.COOKIE_DOMAIN || undefined,
  isProduction: () => process.env.NODE_ENV === 'production',

  vapidPublicKey: process.env.VAPID_PUBLIC_KEY || '',
  vapidPrivateKey: requireEnv('VAPID_PRIVATE_KEY', ''),
  vapidSubject: process.env.VAPID_SUBJECT || 'mailto:admin@kesshroffcollege.edu',

  livekitUrl: process.env.LIVEKIT_URL || '',
  livekitApiKey: process.env.LIVEKIT_API_KEY || '',
  livekitApiSecret: process.env.LIVEKIT_API_SECRET || '',
} as const;
