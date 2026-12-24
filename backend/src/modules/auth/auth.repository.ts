import crypto from 'crypto';
import { prisma } from '../../config/database';

function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

const AUTH_USER_SELECT = {
  id: true,
  username: true,
  email: true,
  firstName: true,
  lastName: true,
  phone: true,
  profilePhoto: true,
  passwordHash: true,
  emailVerified: true,
  mustChangePassword: true,
  status: true,
  failedLoginAttempts: true,
  lockedUntil: true,
  twoFactorEnabled: true,
  twoFactorSecretEncrypted: true,
  twoFactorRecoveryCodes: true,
  twoFactorEnabledAt: true,
  deletedAt: true,
  role: {
    select: { name: true },
  },
  teacherProfile: {
    select: { id: true, firstName: true, lastName: true, phone: true, profilePhoto: true },
  },
  studentProfile: {
    select: { id: true, firstName: true, lastName: true, phone: true, profilePhoto: true },
  },
} as const;

export class AuthRepository {
  async findUserByUsername(username: string) {
    const user = await prisma.user.findUnique({
      where: { username },
      select: AUTH_USER_SELECT,
    });
    if (!user || user.deletedAt) return null;
    return user;
  }

  async findUserByEmail(email: string) {
    return prisma.user.findUnique({
      where: { email },
      select: AUTH_USER_SELECT,
    });
  }

  async findUserById(id: string) {
    return prisma.user.findUnique({
      where: { id },
      select: AUTH_USER_SELECT,
    });
  }

  async updatePassword(userId: string, hash: string) {
    return prisma.user.update({
      where: { id: userId },
      data: {
        passwordHash: hash,
        lastPasswordChangeAt: new Date(),
        mustChangePassword: false,
      },
    });
  }

  async addPasswordHistory(userId: string, hash: string) {
    const count = await prisma.passwordHistory.count({ where: { userId } });
    if (count >= 5) {
      const oldest = await prisma.passwordHistory.findFirst({
        where: { userId },
        orderBy: { createdAt: 'asc' },
      });
      if (oldest) {
        await prisma.passwordHistory.delete({ where: { id: oldest.id } });
      }
    }
    return prisma.passwordHistory.create({
      data: { userId, passwordHash: hash },
    });
  }

  async getPasswordHistory(userId: string): Promise<string[]> {
    const histories = await prisma.passwordHistory.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });
    return histories.map((h) => h.passwordHash);
  }

  async incrementFailedAttempts(userId: string, maxAttempts: number, lockDurationMinutes: number) {
    const user = await prisma.user.update({
      where: { id: userId },
      data: { failedLoginAttempts: { increment: 1 } },
    });

    if (user.failedLoginAttempts >= maxAttempts) {
      const lockedUntil = new Date(Date.now() + lockDurationMinutes * 60 * 1000);
      await prisma.user.update({
        where: { id: userId },
        data: { status: 'LOCKED', lockedUntil },
      });
    }
  }

  async resetFailedAttempts(userId: string) {
    return prisma.user.update({
      where: { id: userId },
      data: {
        failedLoginAttempts: 0,
        status: 'ACTIVE',
        lockedUntil: null,
      },
    });
  }

  async recordSuccessfulLogin(userId: string) {
    return prisma.user.update({
      where: { id: userId },
      data: {
        failedLoginAttempts: 0,
        status: 'ACTIVE',
        lockedUntil: null,
        lastLoginAt: new Date(),
      },
    });
  }

  async updateLastLogin(userId: string) {
    return prisma.user.update({
      where: { id: userId },
      data: { lastLoginAt: new Date() },
    });
  }

  async createSession(userId: string, refreshToken: string, ipAddress?: string, userAgent?: string) {
    return prisma.userSession.create({
      data: {
        userId,
        refreshTokenHash: hashSessionToken(refreshToken),
        ipAddress,
        userAgent,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });
  }

  async deactivateAllSessions(userId: string, excludeRefreshToken?: string) {
    const excludeHash = excludeRefreshToken ? hashSessionToken(excludeRefreshToken) : undefined;
    return prisma.userSession.updateMany({
      where: {
        userId,
        revoked: false,
        ...(excludeHash ? { refreshTokenHash: { not: excludeHash } } : {}),
      },
      data: { revoked: true },
    });
  }

  async findSessionByRefreshToken(refreshToken: string) {
    return prisma.userSession.findUnique({
      where: { refreshTokenHash: hashSessionToken(refreshToken) },
    });
  }

  async revokeSession(refreshToken: string) {
    return prisma.userSession.update({
      where: { refreshTokenHash: hashSessionToken(refreshToken) },
      data: { revoked: true },
    });
  }

  async findSessionsByUserId(userId: string) {
    return prisma.userSession.findMany({
      where: { userId, revoked: false },
      orderBy: { createdAt: 'desc' },
    });
  }

  async revokeSessionById(sessionId: string) {
    return prisma.userSession.update({
      where: { id: sessionId },
      data: { revoked: true },
    });
  }

  async countUserDevices(userId: string) {
    return prisma.userDevice.count({ where: { userId } });
  }

  async upsertDevice(userId: string, deviceIdentifier: string, deviceName?: string, browser?: string, os?: string, ipAddress?: string) {
    return prisma.userDevice.upsert({
      where: { userId_deviceIdentifier: { userId, deviceIdentifier } },
      update: { lastUsedAt: new Date(), deviceName, browser, operatingSystem: os, ipAddress },
      create: { userId, deviceIdentifier, deviceName, browser, operatingSystem: os, ipAddress },
    });
  }

  async removeOldestDevice(userId: string, maxDevices: number) {
    const count = await prisma.userDevice.count({ where: { userId } });
    if (count > maxDevices) {
      const oldest = await prisma.userDevice.findFirst({
        where: { userId },
        orderBy: { lastUsedAt: 'asc' },
      });
      if (oldest) {
        await prisma.userDevice.delete({ where: { id: oldest.id } });
      }
    }
  }

  async findDevicesByUserId(userId: string) {
    return prisma.userDevice.findMany({
      where: { userId },
      orderBy: { lastUsedAt: 'desc' },
    });
  }

  async removeDeviceById(deviceId: string) {
    return prisma.userDevice.delete({ where: { id: deviceId } });
  }

  async createSecurityLog(userId: string | undefined, eventType: string, description?: string, ipAddress?: string, userAgent?: string, details?: any) {
    return prisma.securityLog.create({
      data: {
        userId,
        eventType,
        description,
        ipAddress,
        userAgent,
        details: details || undefined,
      },
    });
  }

  async findSecurityLogs(userId: string, skip: number = 0, take: number = 20) {
    const [logs, total] = await Promise.all([
      prisma.securityLog.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      prisma.securityLog.count({ where: { userId } }),
    ]);
    return { logs, total };
  }

  async findAllSecurityLogs(skip: number = 0, take: number = 20) {
    const [logs, total] = await Promise.all([
      prisma.securityLog.findMany({
        orderBy: { createdAt: 'desc' },
        skip,
        take,
        include: { user: { select: { username: true, email: true } } },
      }),
      prisma.securityLog.count(),
    ]);
    return { logs, total };
  }

  async markEmailVerified(userId: string) {
    return prisma.user.update({
      where: { id: userId },
      data: { emailVerified: true },
    });
  }

  async enableTwoFactor(userId: string, encryptedSecret: string, hashedRecoveryCodes: string[]) {
    return prisma.user.update({
      where: { id: userId },
      data: {
        twoFactorEnabled: true,
        twoFactorSecretEncrypted: encryptedSecret,
        twoFactorRecoveryCodes: hashedRecoveryCodes,
        twoFactorEnabledAt: new Date(),
      },
    });
  }

  async disableTwoFactor(userId: string) {
    return prisma.user.update({
      where: { id: userId },
      data: {
        twoFactorEnabled: false,
        twoFactorSecretEncrypted: null,
        twoFactorRecoveryCodes: [],
        twoFactorEnabledAt: null,
      },
    });
  }

  async updateRecoveryCodes(userId: string, hashedRecoveryCodes: string[]) {
    return prisma.user.update({
      where: { id: userId },
      data: { twoFactorRecoveryCodes: hashedRecoveryCodes },
    });
  }
}
