import { prisma } from '../../config/database';
import { PAGINATION_DEFAULTS } from '../../constants';
import { Prisma } from '@prisma/client';
import { BatchQueryInput } from './validators';

const batchInclude = {
  course: true,
  semester: true,
  students: {
    include: { student: { include: { user: { select: { email: true } } } } },
    where: { leftAt: null },
  },
  teachers: {
    include: { teacher: { include: { user: { select: { email: true } } } } },
    where: { status: 'ACTIVE' as any },
  },
  subjects: { include: { subject: true } },
};

export class BatchRepository {
  async findAll(params: BatchQueryInput & { includeDeleted?: boolean }) {
    const page = params.page || PAGINATION_DEFAULTS.PAGE;
    const limit = Math.min(params.limit || PAGINATION_DEFAULTS.LIMIT, PAGINATION_DEFAULTS.MAX_LIMIT);
    const skip = (page - 1) * limit;

    const where: Prisma.BatchWhereInput = {};
    if (!params.includeDeleted) where.deletedAt = null;

    if (params.search) {
      where.OR = [
        { name: { contains: params.search, mode: 'insensitive' } },
        { code: { contains: params.search, mode: 'insensitive' } },
      ];
    }
    if (params.courseId) where.courseId = params.courseId;
    if (params.semesterId) where.semesterId = params.semesterId;
    if (params.status) where.status = params.status as Prisma.EnumBatchStatusFilter['equals'];

    const orderBy: Prisma.BatchOrderByWithRelationInput = {};
    if (params.sortBy) {
      (orderBy as Record<string, string>)[params.sortBy] = params.sortOrder || 'desc';
    } else {
      orderBy.createdAt = 'desc';
    }

    const [data, total] = await Promise.all([
      prisma.batch.findMany({ where, include: batchInclude, orderBy, skip, take: limit }),
      prisma.batch.count({ where }),
    ]);

    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async findById(id: string) {
    return prisma.batch.findFirst({ where: { id, deletedAt: null }, include: batchInclude });
  }

  async findByIdIncludeDeleted(id: string) {
    return prisma.batch.findUnique({ where: { id }, include: batchInclude });
  }

  async findByCode(code: string) {
    return prisma.batch.findUnique({ where: { code } });
  }

  async create(data: Prisma.BatchCreateInput) {
    return prisma.batch.create({ data, include: batchInclude });
  }

  async update(id: string, data: Prisma.BatchUpdateInput) {
    return prisma.batch.update({ where: { id }, data, include: batchInclude });
  }

  async softDelete(id: string) {
    return prisma.batch.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  async restore(id: string) {
    return prisma.batch.update({ where: { id }, data: { deletedAt: null } });
  }

  async assignStudent(batchId: string, studentId: string, rollNumber: string) {
    return prisma.batchStudent.create({ data: { batchId, studentId, rollNumber } });
  }

  async removeStudent(batchId: string, studentId: string) {
    return prisma.batchStudent.update({
      where: { batchId_studentId: { batchId, studentId } },
      data: { leftAt: new Date(), status: 'INACTIVE' },
    });
  }

  async assignTeacher(batchId: string, teacherId: string) {
    return prisma.batchTeacher.create({ data: { batchId, teacherId } });
  }

  async removeTeacher(batchId: string, teacherId: string) {
    return prisma.batchTeacher.delete({
      where: { batchId_teacherId: { batchId, teacherId } },
    });
  }

  async assignSubject(batchId: string, subjectId: string) {
    return prisma.batchSubject.create({ data: { batchId, subjectId } });
  }

  async removeSubject(batchId: string, subjectId: string) {
    return prisma.batchSubject.delete({
      where: { batchId_subjectId: { batchId, subjectId } },
    });
  }

  async getStudentActiveBatch(studentId: string) {
    return prisma.batchStudent.findFirst({
      where: { studentId, leftAt: null, status: 'ACTIVE' },
    });
  }

  async getAnalytics(id: string) {
    const [studentCount, teacherCount, subjectCount, todayLectures] = await Promise.all([
      prisma.batchStudent.count({ where: { batchId: id, leftAt: null, status: 'ACTIVE' } }),
      prisma.batchTeacher.count({ where: { batchId: id, status: 'ACTIVE' } }),
      prisma.batchSubject.count({ where: { batchId: id } }),
      prisma.lecture.count({
        where: {
          batchId: id,
          scheduledAt: {
            gte: new Date(new Date().setHours(0, 0, 0, 0)),
            lt: new Date(new Date().setHours(24, 0, 0, 0)),
          },
        },
      }),
    ]);
    return { studentCount, teacherCount, subjectCount, todayLectures };
  }
}
