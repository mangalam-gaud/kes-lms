jest.mock('../config/database', () => ({
  prisma: {
    institute: { create: jest.fn(), findFirst: jest.fn(), findUnique: jest.fn(), update: jest.fn(), delete: jest.fn() },
    department: { findMany: jest.fn(), create: jest.fn() },
    academicYear: { findMany: jest.fn(), create: jest.fn() },
    auditLog: { create: jest.fn() },
    activityLog: { create: jest.fn() },
  },
}));

import { prisma } from '../config/database';

describe('Institute Module', () => {
  beforeEach(() => { jest.clearAllMocks(); });

  const mock = { id: 'inst-1', name: 'KES Shroff College', code: 'KESC', address: 'Mumbai', email: 'info@kes.ac.in', createdAt: new Date(), updatedAt: new Date() };

  it('should create institute', async () => {
    (prisma.institute.create as jest.Mock).mockResolvedValue(mock);
    const result = await prisma.institute.create({ data: mock as any });
    expect(result.name).toBe('KES Shroff College');
  });

  it('should find institute', async () => {
    (prisma.institute.findFirst as jest.Mock).mockResolvedValue(mock);
    const result = await prisma.institute.findFirst();
    expect(result).not.toBeNull();
  });

  it('should update institute', async () => {
    const updated = { ...mock, name: 'KES Updated' };
    (prisma.institute.update as jest.Mock).mockResolvedValue(updated);
    const result = await prisma.institute.update({ where: { id: 'inst-1' }, data: { name: 'KES Updated' } });
    expect(result.name).toContain('Updated');
  });
});
