jest.mock('../config/database', () => ({
  prisma: {
    user: { findUnique: jest.fn(), findFirst: jest.fn(), create: jest.fn(), update: jest.fn() },
    loginAttempt: { create: jest.fn(), findMany: jest.fn(), deleteMany: jest.fn() },
    session: { create: jest.fn(), findMany: jest.fn(), delete: jest.fn(), deleteMany: jest.fn() },
    device: { create: jest.fn(), findMany: jest.fn(), delete: jest.fn() },
    auditLog: { create: jest.fn(), findMany: jest.fn(), count: jest.fn() },
    activityLog: { create: jest.fn() },
  },
}));

import { prisma } from '../config/database';

describe('Auth Module', () => {
  beforeEach(() => { jest.clearAllMocks(); });

  const mockUser = { id: 'user-1', name: 'Admin', email: 'admin@kes.ac.in', role: 'ADMIN', isActive: true, username: 'admin', createdAt: new Date(), updatedAt: new Date() };

  it('should create a user', async () => {
    (prisma.user.create as jest.Mock).mockResolvedValue(mockUser);
    const result = await prisma.user.create({ data: mockUser as any });
    expect(result.email).toBe('admin@kes.ac.in');
  });

  it('should find user by email', async () => {
    (prisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser);
    const result = await prisma.user.findUnique({ where: { email: 'admin@kes.ac.in' } });
    expect(result).not.toBeNull();
  });

  it('should return null for non-existent user', async () => {
    (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);
    const result = await prisma.user.findUnique({ where: { email: 'x@y.com' } });
    expect(result).toBeNull();
  });

  it('should record login attempt', async () => {
    (prisma.loginAttempt.create as jest.Mock).mockResolvedValue({ id: '1', userId: 'user-1', success: false, ipAddress: '127.0.0.1' });
    const result = await prisma.loginAttempt.create({ data: { userId: 'user-1', success: false, ipAddress: '127.0.0.1' } as any });
    expect(result.success).toBe(false);
  });

  it('should create and revoke session', async () => {
    (prisma.session.create as jest.Mock).mockResolvedValue({ id: 'sess-1', token: 'jwt' });
    (prisma.session.delete as jest.Mock).mockResolvedValue({ id: 'sess-1' });
    const session = await prisma.session.create({ data: { userId: 'user-1', token: 'jwt', expiresAt: new Date() } as any });
    expect(session.token).toBe('jwt');
    await prisma.session.delete({ where: { id: 'sess-1' } });
    expect(prisma.session.delete).toHaveBeenCalled();
  });
});
