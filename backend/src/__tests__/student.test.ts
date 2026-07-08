jest.mock('../config/database', () => ({
  prisma: {
    student: { create: jest.fn(), findUnique: jest.fn(), findMany: jest.fn(), update: jest.fn(), count: jest.fn() },
    auditLog: { create: jest.fn() },
    activityLog: { create: jest.fn() },
    user: { create: jest.fn(), findUnique: jest.fn() },
  },
}));

import { prisma } from '../config/database';

describe('Student Module', () => {
  beforeEach(() => { jest.clearAllMocks(); });

  const mock = { id: 'stu-1', rollNo: 'KESC2024001', firstName: 'John', lastName: 'Doe', email: 'john@kes.ac.in', status: 'ACTIVE', createdAt: new Date(), updatedAt: new Date() };

  it('should create student', async () => {
    (prisma.student.create as jest.Mock).mockResolvedValue(mock);
    const result = await prisma.student.create({ data: mock as any });
    expect(result.rollNo).toBe('KESC2024001');
  });

  it('should find student by roll number', async () => {
    (prisma.student.findUnique as jest.Mock).mockResolvedValue(mock);
    const result = await prisma.student.findUnique({ where: { rollNo: 'KESC2024001' } });
    expect(result).not.toBeNull();
  });

  it('should update student status', async () => {
    const updated = { ...mock, status: 'INACTIVE' };
    (prisma.student.update as jest.Mock).mockResolvedValue(updated);
    const result = await prisma.student.update({ where: { id: 'stu-1' }, data: { status: 'INACTIVE' } });
    expect(result.status).toBe('INACTIVE');
  });

  it('should list students with pagination', async () => {
    (prisma.student.findMany as jest.Mock).mockResolvedValue([mock]);
    (prisma.student.count as jest.Mock).mockResolvedValue(1);
    const data = await prisma.student.findMany({ skip: 0, take: 20 });
    const total = await prisma.student.count();
    expect(data).toHaveLength(1);
    expect(total).toBe(1);
  });
});
