import { AuthService } from '../modules/auth/auth.service';
import { AuthRepository } from '../modules/auth/auth.repository';
import { generateRefreshToken } from '../utils/jwt';
import { validateExternalFetchUrl, validateProviderUrl } from '../modules/ai/guardrails';
import { closeRedis, getRedis } from '../config/redis';

jest.mock('../modules/auth/auth.repository');

describe('AuthService.refreshTokens', () => {
  const service = new AuthService();
  const mockRepo = (service as unknown as { repository: jest.Mocked<AuthRepository> }).repository;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterAll(async () => {
    await closeRedis();
  });

  it('rejects refresh for SUSPENDED users', async () => {
    const token = generateRefreshToken({ id: 'u1', role: 'STUDENT' });
    mockRepo.findSessionByRefreshToken.mockResolvedValue({
      revoked: false,
      expiresAt: new Date(Date.now() + 60_000),
      ipAddress: '127.0.0.1',
      userAgent: 'jest',
    } as never);
    mockRepo.revokeSession.mockResolvedValue({} as never);
    mockRepo.findUserById.mockResolvedValue({
      id: 'u1',
      status: 'SUSPENDED',
      deletedAt: null,
      lockedUntil: null,
      role: { name: 'STUDENT' },
    } as never);

    await expect(service.refreshTokens(token)).rejects.toMatchObject({ statusCode: 403 });
  });

  it('rejects refresh for LOCKED users whose lock has not expired', async () => {
    const token = generateRefreshToken({ id: 'u2', role: 'STUDENT' });
    mockRepo.findSessionByRefreshToken.mockResolvedValue({
      revoked: false,
      expiresAt: new Date(Date.now() + 60_000),
      ipAddress: '127.0.0.1',
      userAgent: 'jest',
    } as never);
    mockRepo.revokeSession.mockResolvedValue({} as never);
    mockRepo.findUserById.mockResolvedValue({
      id: 'u2',
      status: 'LOCKED',
      deletedAt: null,
      lockedUntil: new Date(Date.now() + 300_000),
      role: { name: 'STUDENT' },
    } as never);

    await expect(service.refreshTokens(token)).rejects.toMatchObject({ statusCode: 423 });
  });
});

describe('SSRF URL guardrails', () => {
  it('blocks loopback, IPv6-mapped IPv4, and numeric IP targets', () => {
    expect(validateExternalFetchUrl('http://127.0.0.1:5000/api').valid).toBe(false);
    expect(validateExternalFetchUrl('https://169.254.169.254/latest/meta-data').valid).toBe(false);
    expect(validateExternalFetchUrl('https://[::ffff:127.0.0.1]/secret').valid).toBe(false);
    expect(validateExternalFetchUrl('https://2130706433/secret').valid).toBe(false);
    expect(validateExternalFetchUrl('https://0x7f000001/secret').valid).toBe(false);
    expect(validateProviderUrl('https://[::ffff:10.0.0.1]/v1', 'custom').valid).toBe(false);
  });

  it('allows public HTTPS URLs', () => {
    expect(validateExternalFetchUrl('https://example.edu/syllabus').valid).toBe(true);
    expect(validateProviderUrl('https://api.openai.com/v1', 'openai').valid).toBe(true);
  });
});

describe('In-memory Redis TTL enforcement', () => {
  afterAll(async () => {
    await closeRedis();
  });

  it('expires keys after TTL seconds', async () => {
    const redis = getRedis();
    await redis.setex('ttl-test', 0.05, 'secret');
    expect(await redis.get('ttl-test')).toBe('secret');
    await new Promise((r) => setTimeout(r, 80));
    expect(await redis.get('ttl-test')).toBeNull();
  });
});
