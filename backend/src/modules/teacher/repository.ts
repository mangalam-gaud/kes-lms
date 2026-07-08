import { prisma } from '../../config/database';
import { PAGINATION_DEFAULTS } from '../../constants';
import { Prisma } from '@prisma/client';
import { TeacherQueryInput } from './validators';

const teacherInclude = {
  user: { select: { id: true, email: true, username: true, status: true, lastLoginAt: true } },
  department: true,
  subjects: {
    include: {
      subject: { include: { course: { select: { name: true } }, semester: { select: { name: true } } } },
    },
  },
  batches: {
    include: { batch: { include: { course: { select: { name: true } } } } },
  },
};

export class TeacherRepository {
  async findAll(params: TeacherQueryInput & { includeDeleted?: boolean }) {
    const page = params.page || PAGINATION_DEFAULTS.PAGE;
    const limit = Math.min(
      params.limit || PAGINATION_DEFAULTS.LIMIT,
      PAGINATION_DEFAULTS.MAX_LIMIT
    );
    const skip = (page - 1) * limit;

    const where: Prisma.TeacherProfileWhereInput = {};

    if (!params.includeDeleted) {
      where.deletedAt = null;
    }

    if (params.search) {
      where.OR = [
        { teacherId: { contains: params.search, mode: 'insensitive' } },
        { firstName: { contains: params.search, mode: 'insensitive' } },
        { lastName: { contains: params.search, mode: 'insensitive' } },
        { phone: { contains: params.search, mode: 'insensitive' } },
        { qualification: { contains: params.search, mode: 'insensitive' } },
        { designation: { contains: params.search, mode: 'insensitive' } },
        { user: { email: { contains: params.search, mode: 'insensitive' } } },
      ];
    }

    if (params.departmentId) where.departmentId = params.departmentId;
    if (params.status) where.status = params.status as Prisma.EnumTeacherStatusFilter['equals'];
    if (params.availability) where.availability = params.availability as Prisma.EnumTeacherAvailabilityFilter['equals'];
    if (params.qualification) where.qualification = { contains: params.qualification, mode: 'insensitive' };
    if (params.designation) where.designation = { contains: params.designation, mode: 'insensitive' };

    const orderBy: Prisma.TeacherProfileOrderByWithRelationInput = {};
    if (params.sortBy) {
      (orderBy as Record<string, string>)[params.sortBy] = params.sortOrder || 'desc';
    } else {
      orderBy.createdAt = 'desc';
    }

    const [data, total] = await Promise.all([
      prisma.teacherProfile.findMany({
        where,
        include: teacherInclude,
        orderBy,
        skip,
        take: limit,
      }),
      prisma.teacherProfile.count({ where }),
    ]);

    return {
      data,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async findById(id: string) {
    return prisma.teacherProfile.findFirst({
      where: { id, deletedAt: null },
      include: teacherInclude,
    });
  }

  async findByIdIncludeDeleted(id: string) {
    return prisma.teacherProfile.findUnique({
      where: { id },
      include: teacherInclude,
    });
  }

  async findByTeacherId(teacherId: string) {
    return prisma.teacherProfile.findFirst({
      where: { teacherId, deletedAt: null },
      include: { user: { select: { id: true, email: true } } },
    });
  }

  async findByEmail(email: string) {
    return prisma.user.findFirst({
      where: { email, deletedAt: null },
      include: { teacherProfile: true },
    });
  }

  async create(data: Prisma.TeacherProfileCreateInput) {
    return prisma.teacherProfile.create({ data, include: teacherInclude });
  }

  async update(id: string, data: Prisma.TeacherProfileUpdateInput) {
    return prisma.teacherProfile.update({ where: { id }, data, include: teacherInclude });
  }

  async softDelete(id: string) {
    return prisma.teacherProfile.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async restore(id: string) {
    return prisma.teacherProfile.update({
      where: { id },
      data: { deletedAt: null },
    });
  }

  async assignSubject(teacherId: string, subjectId: string) {
    return prisma.teacherSubject.create({
      data: { teacherId, subjectId },
      include: {
        subject: { include: { course: { select: { name: true } }, semester: { select: { name: true } } } },
      },
    });
  }

  async removeSubject(teacherId: string, subjectId: string) {
    return prisma.teacherSubject.delete({
      where: { teacherId_subjectId: { teacherId, subjectId } },
    });
  }

  async assignBatch(teacherId: string, batchId: string) {
    return prisma.batchTeacher.create({
      data: { teacherId, batchId },
      include: { batch: { include: { course: { select: { name: true } } } } },
    });
  }

  async removeBatch(teacherId: string, batchId: string) {
    return prisma.batchTeacher.delete({
      where: { batchId_teacherId: { batchId, teacherId } },
    });
  }

  async getSubjectAssignments(teacherId: string) {
    return prisma.teacherSubject.findMany({
      where: { teacherId },
      include: {
        subject: { include: { course: { select: { name: true } }, semester: { select: { name: true } } } },
      },
    });
  }

  async getBatchAssignments(teacherId: string) {
    return prisma.batchTeacher.findMany({
      where: { teacherId },
      include: { batch: { include: { course: { select: { name: true } } } } },
    });
  }

  async updateAvailability(id: string, availability: string) {
    return prisma.teacherProfile.update({
      where: { id },
      data: { availability: availability as any },
      select: { id: true, availability: true, firstName: true, lastName: true },
    });
  }

  async countByDepartment(departmentId: string) {
    return prisma.teacherProfile.count({ where: { departmentId, deletedAt: null } });
  }

  async getWorkload(teacherId: string) {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const [subjectCount, batchCount, todayLectures, upcomingLectures] = await Promise.all([
      prisma.teacherSubject.count({ where: { teacherId } }),
      prisma.batchTeacher.count({ where: { teacherId } }),
      prisma.lecture.count({
        where: { teacherId, scheduledAt: { gte: startOfDay, lt: new Date(startOfDay.getTime() + 86400000) } },
      }),
      prisma.lecture.count({
        where: { teacherId, scheduledAt: { gt: now }, status: 'SCHEDULED' },
      }),
    ]);

    return { subjectCount, batchCount, todayLectures, upcomingLectures };
  }
}
