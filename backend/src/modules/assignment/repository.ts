import { prisma } from '../../config/database';
import { Prisma, AssignmentStatus, SubmissionStatus } from '@prisma/client';

const assignmentInclude = {
  subject: { select: { id: true, name: true } },
  teacher: { select: { id: true, firstName: true, lastName: true } },
  batch: { select: { id: true, name: true } },
  _count: { select: { submissions: true } },
};

const submissionInclude = {
  assignment: { select: { id: true, title: true, totalMarks: true, dueDate: true } },
  student: { select: { id: true, firstName: true, lastName: true, studentId: true } },
};

export class AssignmentRepository {
  async findAllAssignments(query: any) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: Prisma.AssignmentWhereInput = { deletedAt: null };

    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { subject: { name: { contains: query.search, mode: 'insensitive' } } },
        { batch: { name: { contains: query.search, mode: 'insensitive' } } },
        { teacher: { firstName: { contains: query.search, mode: 'insensitive' } } },
        { teacher: { lastName: { contains: query.search, mode: 'insensitive' } } },
      ];
    }
    if (query.subjectId) where.subjectId = query.subjectId;
    if (query.teacherId) where.teacherId = query.teacherId;
    if (query.batchId) where.batchId = query.batchId;
    if (query.status) where.status = query.status as AssignmentStatus;
    if (query.dateFrom || query.dateTo) {
      where.dueDate = {
        ...(query.dateFrom ? { gte: new Date(query.dateFrom) } : {}),
        ...(query.dateTo ? { lte: new Date(query.dateTo) } : {}),
      };
    }

    const orderBy: Prisma.AssignmentOrderByWithRelationInput = {};
    const sortBy = query.sortBy || 'createdAt';
    const sortOrder = query.sortOrder || 'desc';
    const sortableFields = ['title', 'dueDate', 'createdAt', 'totalMarks', 'status'];
    if (sortableFields.includes(sortBy)) {
      (orderBy as any)[sortBy] = sortOrder;
    } else {
      orderBy.createdAt = 'desc';
    }

    const [data, total] = await Promise.all([
      prisma.assignment.findMany({ where, include: assignmentInclude, skip, take: limit, orderBy }),
      prisma.assignment.count({ where }),
    ]);

    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async findAssignmentById(id: string) {
    return prisma.assignment.findUnique({
      where: { id },
      include: {
        ...assignmentInclude,
        submissions: {
          include: { student: { select: { id: true, firstName: true, lastName: true, studentId: true } } },
          orderBy: { submittedAt: 'desc' },
        },
      },
    });
  }

  async createAssignment(data: Prisma.AssignmentCreateInput) {
    return prisma.assignment.create({ data, include: assignmentInclude });
  }

  async updateAssignment(id: string, data: Prisma.AssignmentUpdateInput) {
    return prisma.assignment.update({ where: { id }, data, include: assignmentInclude });
  }

  async softDeleteAssignment(id: string) {
    return prisma.assignment.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  async findAllSubmissions(query: any) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: Prisma.AssignmentSubmissionWhereInput = {};

    if (query.assignmentId) where.assignmentId = query.assignmentId;
    if (query.studentId) where.studentId = query.studentId;
    if (query.status) where.status = query.status as SubmissionStatus;
    if (query.search) {
      where.OR = [
        { student: { firstName: { contains: query.search, mode: 'insensitive' } } },
        { student: { lastName: { contains: query.search, mode: 'insensitive' } } },
        { student: { studentId: { contains: query.search, mode: 'insensitive' } } },
      ];
    }

    const [data, total] = await Promise.all([
      prisma.assignmentSubmission.findMany({ where, include: submissionInclude, skip, take: limit, orderBy: { submittedAt: 'desc' } }),
      prisma.assignmentSubmission.count({ where }),
    ]);

    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async findSubmissionById(id: string) {
    return prisma.assignmentSubmission.findUnique({
      where: { id },
      include: {
        ...submissionInclude,
        assignment: { include: { subject: { select: { id: true, name: true } }, batch: { select: { id: true, name: true } }, teacher: { select: { id: true, firstName: true, lastName: true } } } },
      },
    });
  }

  async findSubmission(assignmentId: string, studentId: string) {
    return prisma.assignmentSubmission.findUnique({
      where: { assignmentId_studentId: { assignmentId, studentId } },
      include: submissionInclude,
    });
  }

  async upsertSubmission(assignmentId: string, studentId: string, data: Prisma.AssignmentSubmissionCreateInput | Prisma.AssignmentSubmissionUpdateInput) {
    return prisma.assignmentSubmission.upsert({
      where: { assignmentId_studentId: { assignmentId, studentId } },
      create: { assignment: { connect: { id: assignmentId } }, student: { connect: { id: studentId } }, ...data } as any,
      update: data as any,
      include: submissionInclude,
    });
  }

  async updateSubmission(id: string, data: Prisma.AssignmentSubmissionUpdateInput) {
    return prisma.assignmentSubmission.update({ where: { id }, data, include: submissionInclude });
  }

  async getAnalytics() {
    const [total, published, draft, closed, submissions, graded] = await Promise.all([
      prisma.assignment.count({ where: { deletedAt: null } }),
      prisma.assignment.count({ where: { status: 'PUBLISHED', deletedAt: null } }),
      prisma.assignment.count({ where: { status: 'DRAFT', deletedAt: null } }),
      prisma.assignment.count({ where: { status: 'CLOSED', deletedAt: null } }),
      prisma.assignmentSubmission.count(),
      prisma.assignmentSubmission.count({ where: { status: 'GRADED' } }),
    ]);

    const avgMarks = await prisma.assignmentSubmission.aggregate({
      _avg: { marks: true },
      where: { status: 'GRADED', marks: { not: null } },
    });

    const lateSubmissions = await prisma.assignmentSubmission.count({ where: { isLate: true } });

    return {
      totalAssignments: total,
      publishedAssignments: published,
      draftAssignments: draft,
      closedAssignments: closed,
      totalSubmissions: submissions,
      gradedSubmissions: graded,
      pendingReviews: submissions - graded,
      lateSubmissions,
      averageMarks: Math.round(avgMarks._avg.marks || 0),
      submissionRate: total > 0 ? Math.round((submissions / (total * 30)) * 100) : 0,
    };
  }

  async getTeacherAnalytics(teacherId: string) {
    const [total, published, pendingReviews] = await Promise.all([
      prisma.assignment.count({ where: { teacherId, deletedAt: null } }),
      prisma.assignment.count({ where: { teacherId, status: 'PUBLISHED', deletedAt: null } }),
      prisma.assignmentSubmission.count({
        where: { assignment: { teacherId }, status: { in: ['SUBMITTED', 'LATE_SUBMITTED'] } },
      }),
    ]);

    return { totalAssignments: total, publishedAssignments: published, pendingReviews };
  }

  async getStudentAnalytics(studentId: string) {
    const [total, submitted, graded, pending] = await Promise.all([
      prisma.assignmentSubmission.count({ where: { studentId } }),
      prisma.assignmentSubmission.count({ where: { studentId, status: { in: ['SUBMITTED', 'LATE_SUBMITTED'] } } }),
      prisma.assignmentSubmission.count({ where: { studentId, status: 'GRADED' } }),
      prisma.assignmentSubmission.count({ where: { studentId, status: 'NOT_SUBMITTED' } }),
    ]);

    return { total, submitted, graded, pending };
  }
}
