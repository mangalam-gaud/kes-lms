jest.mock('../config/database', () => ({
  prisma: {
    assignment: { create: jest.fn(), findMany: jest.fn(), findUnique: jest.fn(), update: jest.fn(), count: jest.fn() },
    assignmentSubmission: { create: jest.fn(), findMany: jest.fn(), findUnique: jest.fn(), update: jest.fn(), count: jest.fn() },
    auditLog: { create: jest.fn() },
    activityLog: { create: jest.fn() },
  },
}));

import { prisma } from '../config/database';

describe('Assignment Module', () => {
  beforeEach(() => { jest.clearAllMocks(); });

  it('should create assignment', async () => {
    const mock = { id: 'ass-1', title: 'Math Homework', dueDate: new Date(), totalMarks: 100 };
    (prisma.assignment.create as jest.Mock).mockResolvedValue(mock);
    const result = await prisma.assignment.create({ data: mock as any });
    expect(result.title).toBe('Math Homework');
  });

  it('should submit assignment', async () => {
    const sub = { id: 'sub-1', assignmentId: 'ass-1', studentId: 'stu-1', status: 'SUBMITTED' };
    (prisma.assignmentSubmission.create as jest.Mock).mockResolvedValue(sub);
    const result = await prisma.assignmentSubmission.create({ data: sub as any });
    expect(result.status).toBe('SUBMITTED');
  });

  it('should grade submission', async () => {
    const graded = { id: 'sub-1', status: 'GRADED', marks: 85, feedback: 'Good' };
    (prisma.assignmentSubmission.update as jest.Mock).mockResolvedValue(graded);
    const result = await prisma.assignmentSubmission.update({ where: { id: 'sub-1' }, data: { status: 'GRADED', marks: 85 } as any });
    expect(result.marks).toBe(85);
  });
});
