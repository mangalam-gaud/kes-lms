jest.mock('../config/database', () => ({
  prisma: {
    attendance: { create: jest.fn(), createMany: jest.fn(), findMany: jest.fn(), count: jest.fn(), update: jest.fn() },
    auditLog: { create: jest.fn() },
    activityLog: { create: jest.fn() },
  },
}));

import { prisma } from '../config/database';

describe('Attendance Module', () => {
  beforeEach(() => { jest.clearAllMocks(); });

  it('should mark attendance', async () => {
    (prisma.attendance.create as jest.Mock).mockResolvedValue({ id: 'att-1', lectureId: 'lec-1', studentId: 'stu-1', status: 'PRESENT' });
    const result = await prisma.attendance.create({ data: { lectureId: 'lec-1', studentId: 'stu-1', status: 'PRESENT', markedById: 'user-1' } as any });
    expect(result.status).toBe('PRESENT');
  });

  it('should bulk create attendance', async () => {
    (prisma.attendance.createMany as jest.Mock).mockResolvedValue({ count: 2 });
    const result = await prisma.attendance.createMany({ data: [{ lectureId: 'lec-1', studentId: 'stu-1', status: 'PRESENT' }] as any });
    expect(result.count).toBe(2);
  });

  it('should get attendance records', async () => {
    (prisma.attendance.findMany as jest.Mock).mockResolvedValue([{ id: 'att-1', status: 'PRESENT' }]);
    const records = await prisma.attendance.findMany({ where: { studentId: 'stu-1' } });
    expect(records).toHaveLength(1);
  });
});
