import { prisma } from '../../config/database';
import { PAGINATION_DEFAULTS } from '../../constants';
import { Prisma } from '@prisma/client';
import { StudentQueryInput } from './students.validator';

export class StudentRepository {
  async findAll(params: StudentQueryInput & { includeDeleted?: boolean }) {
    const page = params.page || PAGINATION_DEFAULTS.PAGE;
    const limit = Math.min(
      params.limit || PAGINATION_DEFAULTS.LIMIT,
      PAGINATION_DEFAULTS.MAX_LIMIT
    );
    const skip = (page - 1) * limit;

    const where: Prisma.StudentProfileWhereInput = {};

    if (!params.includeDeleted) {
      where.deletedAt = null;
    }

    if (params.search) {
      where.OR = [
        { studentId: { contains: params.search, mode: 'insensitive' } },
        { firstName: { contains: params.search, mode: 'insensitive' } },
        { lastName: { contains: params.search, mode: 'insensitive' } },
        { user: { email: { contains: params.search, mode: 'insensitive' } } },
      ];
    }

    if (params.departmentId) {
      where.departmentId = params.departmentId;
    }

    if (params.courseId) {
      where.courseId = params.courseId;
    }

    if (params.semesterId) {
      where.currentSemesterId = params.semesterId;
    }

    if (params.batchId) {
      where.batches = { some: { batchId: params.batchId } };
    }

    if (params.status) {
      where.status = params.status as Prisma.EnumStudentStatusFilter['equals'];
    }

    const orderBy: Prisma.StudentProfileOrderByWithRelationInput = {};
    if (params.sortBy) {
      (orderBy as Record<string, string>)[params.sortBy] = params.sortOrder || 'desc';
    } else {
      orderBy.createdAt = 'desc';
    }

    const [data, total] = await Promise.all([
      prisma.studentProfile.findMany({
        where,
        include: {
          user: {
            select: { id: true, email: true, username: true, status: true },
          },
          department: true,
          course: true,
          currentSemester: true,
          batches: {
            include: { batch: true },
            where: { status: 'ACTIVE' },
            take: 1,
          },
        },
        orderBy,
        skip,
        take: limit,
      }),
      prisma.studentProfile.count({ where }),
    ]);

    return {
      data,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findById(id: string) {
    return prisma.studentProfile.findFirst({
      where: { id, deletedAt: null },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            username: true,
            status: true,
            lastLoginAt: true,
          },
        },
        department: true,
        course: true,
        currentSemester: true,
        batches: { include: { batch: true } },
      },
    });
  }

  async findByStudentId(studentId: string) {
    return prisma.studentProfile.findFirst({
      where: { studentId, deletedAt: null },
      include: {
        user: { select: { id: true, email: true } },
      },
    });
  }

  async findByEmail(email: string) {
    return prisma.user.findFirst({
      where: { email, deletedAt: null },
      include: { studentProfile: true },
    });
  }

  async create(data: Prisma.StudentProfileCreateInput) {
    return prisma.studentProfile.create({ data });
  }

  async update(id: string, data: Prisma.StudentProfileUpdateInput) {
    return prisma.studentProfile.update({ where: { id }, data });
  }

  async softDelete(id: string) {
    return prisma.studentProfile.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async restore(id: string) {
    return prisma.studentProfile.update({
      where: { id },
      data: { deletedAt: null },
    });
  }

  async countByBatch(batchId: string) {
    return prisma.batchStudent.count({
      where: { batchId, status: 'ACTIVE' },
    });
  }

  async getActiveBatch(studentId: string) {
    return prisma.batchStudent.findFirst({
      where: { studentId, status: 'ACTIVE', leftAt: null },
      include: { batch: true },
    });
  }
}
