import { AuthService } from '../modules/auth/auth.service';
import { AuthRepository } from '../modules/auth/auth.repository';
import { closeRedis, getRedis } from '../config/redis';
import { hashPassword } from '../utils/password';
import { encryptTotpSecret, generateRecoveryCodes, generateTotpCode, generateTotpSecret } from '../utils/totp';

jest.mock('../modules/auth/auth.repository');
jest.mock('../modules/dashboard/service', () => ({
  DashboardService: jest.fn().mockImplementation(() => ({
    getAdminDashboard: jest.fn().mockResolvedValue({}),
    getTeacherDashboard: jest.fn().mockResolvedValue({}),
    getStudentDashboard: jest.fn().mockResolvedValue({}),
  })),
}));

describe('AuthService TOTP 2FA flows', () => {
  const service = new AuthService();
  const mockRepo = (service as unknown as { repository: jest.Mocked<AuthRepository> }).repository;

  const secret = generateTotpSecret();
  const encryptedSecret = encryptTotpSecret(secret);
  let passwordHash = '';

  beforeAll(async () => {
    passwordHash = await hashPassword('StrongP@ss123');
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockRepo.createSecurityLog.mockResolvedValue({} as never);
    mockRepo.createSession.mockResolvedValue({} as never);
    mockRepo.recordSuccessfulLogin.mockResolvedValue({} as never);
    mockRepo.deactivateAllSessions.mockResolvedValue({} as never);
    mockRepo.upsertDevice.mockResolvedValue({} as never);
    mockRepo.removeOldestDevice.mockResolvedValue(undefined as never);
    mockRepo.updateRecoveryCodes.mockResolvedValue({} as never);
    mockRepo.disableTwoFactor.mockResolvedValue({} as never);
  });

  afterAll(async () => {
    await closeRedis();
  });

  it('returns requiresTwoFactor challenge without issuing tokens when 2FA is enabled', async () => {
    mockRepo.findUserByUsername.mockResolvedValue({
      id: 'u-2fa',
      username: 'prof.mehta',
      email: 'mehta@kes.edu',
      passwordHash,
      status: 'ACTIVE',
      deletedAt: null,
      lockedUntil: null,
      twoFactorEnabled: true,
      twoFactorSecretEncrypted: encryptedSecret,
      twoFactorRecoveryCodes: [],
      role: { name: 'TEACHER' },
    } as never);

    const res = await service.login('prof.mehta', 'StrongP@ss123');
    expect(res.requiresTwoFactor).toBe(true);
    if (res.requiresTwoFactor) {
      expect(res.challengeToken.length).toBeGreaterThanOrEqual(32);
      expect(res.userHint.username).toBe('prof.mehta');
    }
    expect(mockRepo.createSession).not.toHaveBeenCalled();
  });

  it('completes login with valid TOTP and blocks replay of the same code', async () => {
    const { plainCodes, hashedCodes } = generateRecoveryCodes(2);
    const userObj = {
      id: 'u-replay',
      username: 'student.replay',
      email: 'replay@kes.edu',
      passwordHash,
      status: 'ACTIVE',
      deletedAt: null,
      lockedUntil: null,
      mustChangePassword: false,
      twoFactorEnabled: true,
      twoFactorSecretEncrypted: encryptedSecret,
      twoFactorRecoveryCodes: hashedCodes,
      role: { name: 'STUDENT' },
      studentProfile: { id: 'sp-1', firstName: 'Aarav', lastName: 'Shah', phone: null, profilePhoto: null },
    };

    mockRepo.findUserByUsername.mockResolvedValue(userObj as never);
    mockRepo.findUserById.mockResolvedValue(userObj as never);

    const challenge1 = await service.login('student.replay', 'StrongP@ss123');
    expect(challenge1.requiresTwoFactor).toBe(true);
    if (!challenge1.requiresTwoFactor) return;

    const code = generateTotpCode(secret);
    const ok = await service.verifyTwoFactorLogin(challenge1.challengeToken, code);
    expect(ok.user.id).toBe('u-replay');
    expect(ok.usedRecoveryCode).toBe(false);

    // Replay same code in a second challenge -> blocked
    const challenge2 = await service.login('student.replay', 'StrongP@ss123');
    if (!challenge2.requiresTwoFactor) return;
    await expect(service.verifyTwoFactorLogin(challenge2.challengeToken, code)).rejects.toMatchObject({
      statusCode: 401,
    });

    // Recovery code works once
    const rec = await service.verifyTwoFactorLogin(challenge2.challengeToken, plainCodes[0]);
    expect(rec.usedRecoveryCode).toBe(true);
    expect(mockRepo.updateRecoveryCodes).toHaveBeenCalledWith('u-replay', [hashedCodes[1]]);
  });

  it('revokes challenge after 5 failed 2FA verification attempts', async () => {
    const userObj = {
      id: 'u-brute',
      username: 'student.brute',
      email: 'brute@kes.edu',
      passwordHash,
      status: 'ACTIVE',
      deletedAt: null,
      lockedUntil: null,
      twoFactorEnabled: true,
      twoFactorSecretEncrypted: encryptedSecret,
      twoFactorRecoveryCodes: [],
      role: { name: 'STUDENT' },
    };

    mockRepo.findUserByUsername.mockResolvedValue(userObj as never);
    mockRepo.findUserById.mockResolvedValue(userObj as never);

    const challenge = await service.login('student.brute', 'StrongP@ss123');
    if (!challenge.requiresTwoFactor) return;

    for (let i = 0; i < 4; i++) {
      await expect(service.verifyTwoFactorLogin(challenge.challengeToken, '000000')).rejects.toMatchObject({
        statusCode: 401,
      });
    }
    await expect(service.verifyTwoFactorLogin(challenge.challengeToken, '000000')).rejects.toMatchObject({
      statusCode: 429,
    });
    // Subsequent attempts fail immediately because challenge was revoked
    await expect(service.verifyTwoFactorLogin(challenge.challengeToken, generateTotpCode(secret))).rejects.toMatchObject({
      statusCode: 401,
    });
  });

  it('requires current password to disable 2FA', async () => {
    const redis = getRedis();
    await redis.del('2fa-last-step:u-disable');

    mockRepo.findUserById.mockResolvedValue({
      id: 'u-disable',
      username: 'admin.one',
      email: 'admin@kes.edu',
      passwordHash,
      status: 'ACTIVE',
      deletedAt: null,
      twoFactorEnabled: true,
      twoFactorSecretEncrypted: encryptedSecret,
      twoFactorRecoveryCodes: [],
      role: { name: 'ADMIN' },
    } as never);

    await expect(service.disableTwoFactor('u-disable', 'WrongPass!1', generateTotpCode(secret))).rejects.toMatchObject({
      statusCode: 401,
    });
    await service.disableTwoFactor('u-disable', 'StrongP@ss123', generateTotpCode(secret));
    expect(mockRepo.disableTwoFactor).toHaveBeenCalledWith('u-disable');
  });
});
