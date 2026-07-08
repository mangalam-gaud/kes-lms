import { prisma } from '../../config/database';
import { PAGINATION_DEFAULTS } from '../../constants';
import { Prisma } from '@prisma/client';

export class SubjectRepository {
  async findAll(params: {
    page?: number;
    limit?: number;
    search?: string;
    courseId?: string;
    semesterId?: string;
    status?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }) {
    const page = params.page || PAGINATION_DEFAULTS.PAGE;
    const limit = Math.min(params.limit || PAGINATION_DEFAULTS.LIMIT, PAGINATION_DEFAULTS.MAX_LIMIT);
    const skip = (page - 1) * limit;

    const where: Prisma.SubjectWhereInput = { deletedAt: null };

    if (params.search) {
      where.OR = [
        { name: { contains: params.search, mode: 'insensitive' } },
        { code: { contains: params.search, mode: 'insensitive' } },
      ];
    }

    if (params.courseId) {
      where.courseId = params.courseId;
    }

    if (params.semesterId) {
      where.semesterId = params.semesterId;
    }

    if (params.status) {
      where.status = params.status as any;
    }

    const orderBy: Prisma.SubjectOrderByWithRelationInput = {};
    if (params.sortBy) {
      orderBy[params.sortBy as keyof Prisma.SubjectOrderByWithRelationInput] = params.sortOrder || 'desc';
    } else {
      orderBy.createdAt = 'desc';
    }

    const [data, total] = await Promise.all([
      prisma.subject.findMany({
        where,
        include: { course: true, semester: true },
        orderBy,
        skip,
        take: limit,
      }),
      prisma.subject.count({ where }),
    ]);

    return {
      data,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async findById(id: string) {
    return prisma.subject.findFirst({
      where: { id, deletedAt: null },
      include: { course: true, semester: true },
    });
  }

  async findByCode(code: string, courseId?: string) {
    const where: Prisma.SubjectWhereInput = { code, deletedAt: null };
    if (courseId) {
      where.courseId = courseId;
    }
    return prisma.subject.findFirst({ where });
  }

  async create(data: Prisma.SubjectCreateInput) {
    return prisma.subject.create({ data });
  }

  async update(id: string, data: Prisma.SubjectUpdateInput) {
    return prisma.subject.update({
      where: { id },
      data,
    });
  }

  async softDelete(id: string) {
    return prisma.subject.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async restore(id: string) {
    return prisma.subject.update({
      where: { id },
      data: { deletedAt: null },
    });
  }

  async countDependentChapters(subjectId: string) {
    return prisma.chapter.count({
      where: { subjectId },
    });
  }
}
