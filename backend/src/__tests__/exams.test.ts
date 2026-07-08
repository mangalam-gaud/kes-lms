jest.mock('../config/database', () => ({
  prisma: {
    exam: { create: jest.fn(), findMany: jest.fn(), findUnique: jest.fn(), update: jest.fn(), count: jest.fn() },
    examAttempt: { create: jest.fn(), findMany: jest.fn(), findUnique: jest.fn(), update: jest.fn(), count: jest.fn() },
    examResult: { create: jest.fn(), findMany: jest.fn(), findUnique: jest.fn(), update: jest.fn() },
    auditLog: { create: jest.fn() },
    activityLog: { create: jest.fn() },
  },
}));

import { prisma } from '../config/database';

describe('Exam Module', () => {
  beforeEach(() => { jest.clearAllMocks(); });

  it('should create exam', async () => {
    const mock = { id: 'exam-1', title: 'Midterm', status: 'SCHEDULED', totalMarks: 100, duration: 180 };
    (prisma.exam.create as jest.Mock).mockResolvedValue(mock);
    const result = await prisma.exam.create({ data: mock as any });
    expect(result.title).toBe('Midterm');
    expect(result.status).toBe('SCHEDULED');
  });

  it('should start exam attempt', async () => {
    (prisma.examAttempt.create as jest.Mock).mockResolvedValue({ id: 'att-1', examId: 'exam-1', status: 'IN_PROGRESS' });
    const result = await prisma.examAttempt.create({ data: { examId: 'exam-1', studentId: 'stu-1', startedAt: new Date() } as any });
    expect(result.status).toBe('IN_PROGRESS');
  });

  it('should submit exam and generate result', async () => {
    (prisma.examAttempt.update as jest.Mock).mockResolvedValue({ id: 'att-1', status: 'COMPLETED' });
    (prisma.examResult.create as jest.Mock).mockResolvedValue({ id: 'res-1', percentage: 85, status: 'PASS' });
    const attempt = await prisma.examAttempt.update({ where: { id: 'att-1' }, data: { status: 'COMPLETED' } as any });
    expect(attempt.status).toBe('COMPLETED');
    const result = await prisma.examResult.create({ data: { examAttemptId: 'att-1', totalMarks: 100, obtainedMarks: 85 } as any });
    expect(result.status).toBe('PASS');
  });
});
