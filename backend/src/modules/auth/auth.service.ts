import { AuthRepository } from './auth.repository';
import { comparePassword, hashPassword, validatePassword, checkPasswordHistory } from '../../utils/password';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../../utils/jwt';
import { env } from '../../config/env';
import { AppError } from '../../middleware/errorHandler';
import {
  LoginResponse,
  TwoFactorChallengeResponse,
  TwoFactorSetupResponse,
  TwoFactorStatusResponse,
  AuthTokens,
  UserSessionResponse,
  UserDeviceResponse,
  SecurityLogResponse,
} from './auth.types';
import {
  buildOtpAuthUri,
  consumeRecoveryCode,
  decryptTotpSecret,
  encryptTotpSecret,
  generateRecoveryCodes,
  generateTotpSecret,
  verifyTotpCode,
} from '../../utils/totp';
import { logger } from '../../utils/logger';
import { getRedis } from '../../config/redis';
import { getPermissionsForRole } from '../../config/rbac';
import { invalidateAuthCache } from '../../middleware/auth';
import { DashboardService } from '../dashboard/service';
import crypto from 'crypto';

const dashboardService = new DashboardService();

const ME_CACHE_TTL_MS = 60_000;
const meCache = new Map<string, { value: Record<string, unknown>; expiresAt: number }>();

function setMeCache(userId: string, value: Record<string, unknown>) {
  if (meCache.size > 500) {
    const now = Date.now();
    for (const [k, v] of meCache.entries()) {
      if (v.expiresAt <= now) meCache.delete(k);
    }
  }
  meCache.set(userId, { value, expiresAt: Date.now() + ME_CACHE_TTL_MS });
}

export function invalidateMeCache(userId: string) {
  meCache.delete(userId);
  invalidateAuthCache(userId);
}

function warmDashboardCache(userId: string, role: string) {
  const promise =
    role === 'ADMIN'
      ? dashboardService.getAdminDashboard()
      : role === 'TEACHER'
      ? dashboardService.getTeacherDashboard(userId)
      : role === 'STUDENT'
      ? dashboardService.getStudentDashboard(userId)
      : null;
  promise?.catch((err) => {
    logger.warn('Background dashboard warmup failed', { userId, role, err: err instanceof Error ? err.message : String(err) });
  });
}

export class AuthService {
  private repository = new AuthRepository();

  async login(
    username: string,
    password: string,
    ipAddress?: string,
    userAgent?: string,
    deviceId?: string,
    deviceName?: string
  ): Promise<
    | { requiresTwoFactor: true; challengeToken: string; userHint: TwoFactorChallengeResponse['userHint'] }
    | { requiresTwoFactor?: false; user: LoginResponse['user']; mustChangePassword: boolean; accessToken: string; refreshToken: string }
  > {
    const user = await this.repository.findUserByUsername(username);

    if (!user) {
      throw new AppError(401, 'Invalid credentials');
    }

    if (user.status === 'INACTIVE' || user.status === 'SUSPENDED') {
      throw new AppError(403, 'Account is deactivated');
    }

    if (user.status === 'LOCKED' && user.lockedUntil && user.lockedUntil > new Date()) {
      const remainingMinutes = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000);
      throw new AppError(423, `Account is locked. Try again in ${remainingMinutes} minutes`);
    }

    if (user.status === 'LOCKED' && user.lockedUntil && user.lockedUntil <= new Date()) {
      await this.repository.resetFailedAttempts(user.id);
    }

    const isValid = await comparePassword(password, user.passwordHash);
    if (!isValid) {
      await this.repository.incrementFailedAttempts(
        user.id,
        env.maxFailedLoginAttempts,
        env.accountLockDurationMinutes
      );

      await this.repository.createSecurityLog(
        user.id,
        'FAILED_LOGIN',
        `Failed login attempt ${(user.failedLoginAttempts || 0) + 1}`,
        ipAddress,
        userAgent
      );

      throw new AppError(401, 'Invalid credentials');
    }

    if (user.twoFactorEnabled && user.twoFactorSecretEncrypted) {
      const redis = getRedis();
      const challengeToken = crypto.randomBytes(32).toString('hex');
      const challengeHash = crypto.createHash('sha256').update(challengeToken).digest('hex');
      await redis.setex(
        `2fa-challenge:${challengeHash}`,
        5 * 60,
        JSON.stringify({
          userId: user.id,
          username: user.username,
          ipAddress: ipAddress || null,
          userAgent: userAgent || null,
          deviceId: deviceId || null,
          deviceName: deviceName || null,
          attempts: 0,
        })
      );

      await this.repository.createSecurityLog(
        user.id,
        'TWO_FACTOR_CHALLENGE',
        'Password verified; awaiting TOTP 2FA verification',
        ipAddress,
        userAgent
      );

      return {
        requiresTwoFactor: true,
        challengeToken,
        userHint: { username: user.username },
      };
    }

    return this.completeLoginSession(user, ipAddress, userAgent, deviceId, deviceName);
  }

  private async completeLoginSession(
    user: NonNullable<Awaited<ReturnType<AuthRepository['findUserById']>>>,
    ipAddress?: string,
    userAgent?: string,
    deviceId?: string,
    deviceName?: string
  ): Promise<{ requiresTwoFactor: false; user: LoginResponse['user']; mustChangePassword: boolean; accessToken: string; refreshToken: string }> {
    const tokens = await this.generateTokens(user.id, user.role.name, user.email || undefined);

    await Promise.all([
      this.repository.createSession(user.id, tokens.refreshToken, ipAddress, userAgent),
      this.repository.recordSuccessfulLogin(user.id),
    ]);

    void Promise.allSettled([
      this.repository.deactivateAllSessions(user.id, tokens.refreshToken),
      deviceId
        ? this.repository
            .upsertDevice(user.id, deviceId, deviceName, undefined, undefined, ipAddress)
            .then(() => this.repository.removeOldestDevice(user.id, env.maxRememberedDevices))
        : Promise.resolve(),
      this.repository.createSecurityLog(user.id, 'LOGIN_SUCCESS', 'Login successful', ipAddress, userAgent),
    ]).catch((err) => {
      logger.warn('Post-login background tasks error', { userId: user.id, err: String(err) });
    });

    const profile = user.teacherProfile || user.studentProfile;
    const roleName = user.role.name;
    const permissions = getPermissionsForRole(roleName);
    const resolvedProfile = {
      firstName: profile?.firstName || user.firstName || '',
      lastName: profile?.lastName || user.lastName || '',
      phone: profile?.phone ?? user.phone ?? null,
      imageUrl: profile?.profilePhoto || user.profilePhoto || null,
    };

    setMeCache(user.id, {
      id: user.id,
      username: user.username,
      role: roleName,
      email: user.email,
      emailVerified: user.emailVerified,
      mustChangePassword: user.mustChangePassword,
      twoFactorEnabled: Boolean(user.twoFactorEnabled),
      twoFactorEnabledAt: user.twoFactorEnabledAt ?? null,
      status: 'ACTIVE',
      permissions,
      profile: {
        id: profile?.id,
        ...resolvedProfile,
      },
    });

    warmDashboardCache(user.id, roleName);

    logger.info(`User ${user.username} logged in`, { userId: user.id, role: roleName });

    return {
      requiresTwoFactor: false,
      user: {
        id: user.id,
        role: roleName,
        email: user.email,
        twoFactorEnabled: Boolean(user.twoFactorEnabled),
        twoFactorEnabledAt: user.twoFactorEnabledAt ?? null,
        permissions,
        profile: resolvedProfile,
      },
      mustChangePassword: user.mustChangePassword,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    };
  }

  private async verifyUserSecondFactor(
    user: NonNullable<Awaited<ReturnType<AuthRepository['findUserById']>>>,
    code: string,
    allowRecoveryCode: boolean
  ): Promise<{ usedRecoveryCode: boolean; remainingRecoveryHashes?: string[] }> {
    if (!user.twoFactorEnabled || !user.twoFactorSecretEncrypted) {
      throw new AppError(400, 'Two-factor authentication is not enabled for this account');
    }

    const secret = decryptTotpSecret(user.twoFactorSecretEncrypted);
    const totpCheck = verifyTotpCode(secret, code, { window: 1 });
    if (totpCheck.valid && totpCheck.matchedStep !== null) {
      const redis = getRedis();
      const lastStepKey = `2fa-last-step:${user.id}`;
      const lastStep = await redis.get(lastStepKey);
      if (lastStep && Number(lastStep) >= totpCheck.matchedStep) {
        throw new AppError(401, 'This verification code was already used. Wait for the next code.');
      }
      await redis.setex(lastStepKey, 90, String(totpCheck.matchedStep));
      return { usedRecoveryCode: false };
    }

    if (allowRecoveryCode) {
      const recovery = consumeRecoveryCode(code, user.twoFactorRecoveryCodes || []);
      if (recovery.valid) {
        await this.repository.updateRecoveryCodes(user.id, recovery.remainingHashes);
        return { usedRecoveryCode: true, remainingRecoveryHashes: recovery.remainingHashes };
      }
    }

    throw new AppError(401, 'Invalid verification code');
  }

  async verifyTwoFactorLogin(
    challengeToken: string,
    code: string
  ): Promise<{ user: LoginResponse['user']; mustChangePassword: boolean; accessToken: string; refreshToken: string; usedRecoveryCode: boolean }> {
    const redis = getRedis();
    const challengeHash = crypto.createHash('sha256').update(challengeToken).digest('hex');
    const challengeKey = `2fa-challenge:${challengeHash}`;
    const raw = await redis.get(challengeKey);

    if (!raw) {
      throw new AppError(401, 'Verification session expired. Please sign in again.');
    }

    const challenge = JSON.parse(raw) as {
      userId: string;
      username: string;
      ipAddress: string | null;
      userAgent: string | null;
      deviceId: string | null;
      deviceName: string | null;
      attempts: number;
    };

    const user = await this.repository.findUserById(challenge.userId);
    if (!user || user.deletedAt || user.status !== 'ACTIVE') {
      await redis.del(challengeKey);
      throw new AppError(403, 'Account is unavailable');
    }

    try {
      const check = await this.verifyUserSecondFactor(user, code, true);
      await redis.del(challengeKey);
      if (check.usedRecoveryCode) {
        await this.repository.createSecurityLog(
          user.id,
          'TWO_FACTOR_RECOVERY_USED',
          `Signed in using a backup recovery code (${check.remainingRecoveryHashes?.length ?? 0} remaining)`,
          challenge.ipAddress || undefined,
          challenge.userAgent || undefined
        );
      }
      const session = await this.completeLoginSession(
        user,
        challenge.ipAddress || undefined,
        challenge.userAgent || undefined,
        challenge.deviceId || undefined,
        challenge.deviceName || undefined
      );
      return { ...session, usedRecoveryCode: check.usedRecoveryCode };
    } catch (err) {
      const nextAttempts = challenge.attempts + 1;
      if (nextAttempts >= 5) {
        await redis.del(challengeKey);
        await this.repository.createSecurityLog(
          user.id,
          'TWO_FACTOR_FAILED',
          'Too many failed 2FA attempts; challenge revoked',
          challenge.ipAddress || undefined,
          challenge.userAgent || undefined
        );
        throw new AppError(429, 'Too many failed verification attempts. Please sign in again.');
      }
      await redis.setex(challengeKey, 5 * 60, JSON.stringify({ ...challenge, attempts: nextAttempts }));
      await this.repository.createSecurityLog(
        user.id,
        'TWO_FACTOR_FAILED',
        `Failed 2FA verification attempt ${nextAttempts}`,
        challenge.ipAddress || undefined,
        challenge.userAgent || undefined
      );
      throw err;
    }
  }

  async getTwoFactorStatus(userId: string): Promise<TwoFactorStatusResponse> {
    const user = await this.repository.findUserById(userId);
    if (!user || user.deletedAt) throw new AppError(404, 'User not found');
    return {
      enabled: Boolean(user.twoFactorEnabled),
      enabledAt: user.twoFactorEnabledAt ?? null,
      recoveryCodesRemaining: user.twoFactorEnabled ? (user.twoFactorRecoveryCodes?.length ?? 0) : 0,
    };
  }

  async initiateTwoFactorSetup(userId: string): Promise<TwoFactorSetupResponse> {
    const user = await this.repository.findUserById(userId);
    if (!user || user.deletedAt) throw new AppError(404, 'User not found');
    if (user.twoFactorEnabled) {
      throw new AppError(400, 'Two-factor authentication is already enabled');
    }

    const secret = generateTotpSecret(20);
    const issuer = 'KES Shroff LMS';
    const accountName = user.email || user.username;
    const otpauthUri = buildOtpAuthUri({ secret, accountName, issuer });

    const redis = getRedis();
    await redis.setex(`2fa-setup:${userId}`, 10 * 60, encryptTotpSecret(secret));

    return { secret, otpauthUri, issuer, accountName };
  }

  async confirmTwoFactorSetup(userId: string, code: string): Promise<{ enabled: true; recoveryCodes: string[] }> {
    const user = await this.repository.findUserById(userId);
    if (!user || user.deletedAt) throw new AppError(404, 'User not found');
    if (user.twoFactorEnabled) {
      throw new AppError(400, 'Two-factor authentication is already enabled');
    }

    const redis = getRedis();
    const pendingEncrypted = await redis.get(`2fa-setup:${userId}`);
    if (!pendingEncrypted) {
      throw new AppError(400, 'Setup session expired. Start 2FA setup again.');
    }

    const secret = decryptTotpSecret(pendingEncrypted);
    const check = verifyTotpCode(secret, code, { window: 1 });
    if (!check.valid || check.matchedStep === null) {
      throw new AppError(400, 'Invalid 6-digit verification code. Check your authenticator app clock and try again.');
    }

    const { plainCodes, hashedCodes } = generateRecoveryCodes(10);
    await this.repository.enableTwoFactor(userId, encryptTotpSecret(secret), hashedCodes);
    await redis.del(`2fa-setup:${userId}`);
    await redis.setex(`2fa-last-step:${userId}`, 90, String(check.matchedStep));
    invalidateMeCache(userId);

    await this.repository.createSecurityLog(userId, 'TWO_FACTOR_ENABLED', 'TOTP two-factor authentication enabled');
    return { enabled: true, recoveryCodes: plainCodes };
  }

  async disableTwoFactor(userId: string, password: string, code: string): Promise<void> {
    const user = await this.repository.findUserById(userId);
    if (!user || user.deletedAt) throw new AppError(404, 'User not found');

    const validPassword = await comparePassword(password, user.passwordHash);
    if (!validPassword) {
      throw new AppError(401, 'Current password is incorrect');
    }

    await this.verifyUserSecondFactor(user, code, true);
    await this.repository.disableTwoFactor(userId);
    invalidateMeCache(userId);

    await this.repository.createSecurityLog(userId, 'TWO_FACTOR_DISABLED', 'TOTP two-factor authentication disabled');
  }

  async regenerateRecoveryCodes(userId: string, password: string, code: string): Promise<{ recoveryCodes: string[] }> {
    const user = await this.repository.findUserById(userId);
    if (!user || user.deletedAt) throw new AppError(404, 'User not found');

    const validPassword = await comparePassword(password, user.passwordHash);
    if (!validPassword) {
      throw new AppError(401, 'Current password is incorrect');
    }

    await this.verifyUserSecondFactor(user, code, false);
    const { plainCodes, hashedCodes } = generateRecoveryCodes(10);
    await this.repository.updateRecoveryCodes(userId, hashedCodes);

    await this.repository.createSecurityLog(userId, 'TWO_FACTOR_RECOVERY_REGENERATED', 'Backup recovery codes regenerated');
    return { recoveryCodes: plainCodes };
  }

  async logout(userId: string): Promise<void> {
    invalidateMeCache(userId);
    await this.repository.deactivateAllSessions(userId);
    void this.repository.createSecurityLog(userId, 'LOGOUT', 'User logged out').catch(() => {});
  }

  async refreshTokens(refreshTokenStr: string): Promise<{ tokens: AuthTokens; refreshToken: string }> {
    let payload: any;
    try {
      payload = verifyRefreshToken(refreshTokenStr);
    } catch {
      throw new AppError(401, 'Invalid refresh token');
    }

    const storedSession = await this.repository.findSessionByRefreshToken(refreshTokenStr);
    if (!storedSession || storedSession.revoked) {
      throw new AppError(401, 'Refresh token has been revoked');
    }

    if (storedSession.expiresAt < new Date()) {
      throw new AppError(401, 'Refresh token expired');
    }

    await this.repository.revokeSession(refreshTokenStr);

    const user = await this.repository.findUserById(payload.id);
    if (!user || user.deletedAt) {
      throw new AppError(401, 'User not found or inactive');
    }
    if (user.status === 'INACTIVE' || user.status === 'SUSPENDED') {
      throw new AppError(403, 'Account is deactivated');
    }
    if (user.status === 'LOCKED' && user.lockedUntil && user.lockedUntil > new Date()) {
      throw new AppError(423, 'Account is locked');
    }

    const tokens = await this.generateTokens(user.id, user.role.name, user.email || undefined);

    await this.repository.createSession(
      user.id,
      tokens.refreshToken,
      storedSession.ipAddress ?? undefined,
      storedSession.userAgent ?? undefined
    );

    return { tokens, refreshToken: tokens.refreshToken };
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
    const user = await this.repository.findUserById(userId);
    if (!user) throw new AppError(400, 'User not found');

    if (currentPassword === newPassword) {
      throw new AppError(400, 'New password must be different from current password');
    }

    const validation = validatePassword(newPassword, user.username);
    if (!validation.valid) {
      throw new AppError(400, validation.message!);
    }

    const isValid = await comparePassword(currentPassword, user.passwordHash);
    if (!isValid) {
      throw new AppError(400, 'Current password is incorrect');
    }

    const history = await this.repository.getPasswordHistory(userId);
    const notReused = await checkPasswordHistory(newPassword, history);
    if (!notReused) {
      throw new AppError(400, 'Password has been used recently. Please choose a different password');
    }

    const hash = await hashPassword(newPassword);
    await this.repository.updatePassword(userId, hash);
    await this.repository.addPasswordHistory(userId, user.passwordHash);

    await this.repository.deactivateAllSessions(userId);
    invalidateMeCache(userId);
    await this.repository.createSecurityLog(userId, 'PASSWORD_CHANGED', 'Password changed successfully');
  }

  async forgotPassword(email: string): Promise<string | null> {
    const userRecord = await this.repository.findUserByEmail(email);
    if (!userRecord) return null;

    const redis = getRedis();
    const resetToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');

    await redis.setex(`password-reset:${tokenHash}`, 15 * 60, userRecord.id);

    await this.repository.createSecurityLog(userRecord.id, 'PASSWORD_RESET_REQUESTED', 'Password reset requested');

    return resetToken;
  }

  async resetPassword(token: string, password: string): Promise<void> {
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const redis = getRedis();
    const userId = await redis.get(`password-reset:${tokenHash}`);

    if (!userId) {
      throw new AppError(400, 'Invalid or expired reset token');
    }

    const user = await this.repository.findUserById(userId);
    if (!user) throw new AppError(400, 'User not found');

    const validation = validatePassword(password, user.username);
    if (!validation.valid) {
      throw new AppError(400, validation.message!);
    }

    const hash = await hashPassword(password);
    await this.repository.updatePassword(userId, hash);
    await this.repository.addPasswordHistory(userId, user.passwordHash);
    await this.repository.deactivateAllSessions(userId);
    invalidateMeCache(userId);
    await redis.del(`password-reset:${tokenHash}`);

    await this.repository.createSecurityLog(userId, 'PASSWORD_RESET_COMPLETED', 'Password reset completed');
  }

  async verifyEmail(token: string): Promise<void> {
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const redis = getRedis();
    const userId = await redis.get(`email-verify:${tokenHash}`);

    if (!userId) {
      throw new AppError(400, 'Invalid or expired verification token');
    }

    await this.repository.markEmailVerified(userId);
    invalidateMeCache(userId);
    await redis.del(`email-verify:${tokenHash}`);

    await this.repository.createSecurityLog(userId, 'EMAIL_VERIFIED', 'Email verified successfully');
  }

  async resendVerification(email: string): Promise<string | null> {
    const user = await this.repository.findUserByEmail(email);
    if (!user || user.emailVerified) return null;

    const redis = getRedis();
    const verifyToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(verifyToken).digest('hex');

    await redis.setex(`email-verify:${tokenHash}`, 24 * 60 * 60, user.id);

    return verifyToken;
  }

  async me(userId: string) {
    const cached = meCache.get(userId);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.value;
    }

    const user = await this.repository.findUserById(userId);
    if (!user) throw new AppError(404, 'User not found');

    const profile = user.teacherProfile || user.studentProfile;
    const roleName = user.role.name;
    const permissions = getPermissionsForRole(roleName);

    const payload = {
      id: user.id,
      username: user.username,
      role: roleName,
      email: user.email,
      emailVerified: user.emailVerified,
      mustChangePassword: user.mustChangePassword,
      twoFactorEnabled: Boolean(user.twoFactorEnabled),
      twoFactorEnabledAt: user.twoFactorEnabledAt ?? null,
      status: user.status,
      permissions,
      profile: {
        id: profile?.id,
        firstName: profile?.firstName || user.firstName || '',
        lastName: profile?.lastName || user.lastName || '',
        phone: profile?.phone ?? user.phone ?? null,
        imageUrl: profile?.profilePhoto || user.profilePhoto || null,
      },
    };
    setMeCache(userId, payload);
    return payload;
  }

  async getSessions(userId: string): Promise<UserSessionResponse[]> {
    const sessions = await this.repository.findSessionsByUserId(userId);
    return sessions.map((s) => ({
      id: s.id,
      createdAt: s.createdAt,
      expiresAt: s.expiresAt,
      ipAddress: s.ipAddress,
      userAgent: s.userAgent,
      isCurrent: !s.revoked,
    }));
  }

  async revokeSession(userId: string, sessionId: string): Promise<void> {
    const session = await this.repository.findSessionsByUserId(userId);
    const target = session.find((s) => s.id === sessionId);
    if (!target) throw new AppError(404, 'Session not found');

    await this.repository.revokeSessionById(sessionId);
    await this.repository.createSecurityLog(userId, 'SESSION_REVOKED', `Session ${sessionId} revoked`);
  }

  async getDevices(userId: string): Promise<UserDeviceResponse[]> {
    const devices = await this.repository.findDevicesByUserId(userId);
    return devices.map((d) => ({
      id: d.id,
      deviceIdentifier: d.deviceIdentifier,
      deviceName: d.deviceName,
      browser: d.browser,
      operatingSystem: d.operatingSystem,
      lastUsedAt: d.lastUsedAt,
      ipAddress: d.ipAddress,
      createdAt: d.createdAt,
    }));
  }

  async removeDevice(userId: string, deviceId: string): Promise<void> {
    const devices = await this.repository.findDevicesByUserId(userId);
    const target = devices.find((d) => d.id === deviceId);
    if (!target) throw new AppError(404, 'Device not found');

    await this.repository.removeDeviceById(deviceId);
    await this.repository.createSecurityLog(userId, 'DEVICE_REMOVED', `Device ${deviceId} removed`);
  }

  async getSecurityLogs(userId: string, page: number = 1, limit: number = 20): Promise<{ logs: SecurityLogResponse[]; total: number }> {
    const skip = (page - 1) * limit;
    const { logs, total } = await this.repository.findSecurityLogs(userId, skip, limit);
    return {
      logs: logs.map((l) => ({
        id: l.id,
        eventType: l.eventType,
        description: l.description,
        ipAddress: l.ipAddress,
        userAgent: l.userAgent,
        createdAt: l.createdAt,
      })),
      total,
    };
  }

  async getAllSecurityLogs(page: number = 1, limit: number = 20): Promise<{ logs: (SecurityLogResponse & { username?: string })[]; total: number }> {
    const skip = (page - 1) * limit;
    const { logs, total } = await this.repository.findAllSecurityLogs(skip, limit);
    return {
      logs: logs.map((l) => ({
        id: l.id,
        eventType: l.eventType,
        description: l.description,
        ipAddress: l.ipAddress,
        userAgent: l.userAgent,
        createdAt: l.createdAt,
        username: (l as any).user?.username,
      })),
      total,
    };
  }

  private async generateTokens(
    userId: string,
    role: string,
    email?: string
  ): Promise<AuthTokens> {
    const payload = { id: userId, role, email };
    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    return {
      accessToken,
      refreshToken,
      expiresIn: 900,
    };
  }
}
