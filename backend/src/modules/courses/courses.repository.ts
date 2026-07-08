import { prisma } from '../../config/database';
import { PAGINATION_DEFAULTS } from '../../constants';
import { Prisma } from '@prisma/client';

export class CourseRepository {
  async findAll(params: {
    page?: number;
    limit?: number;
    search?: string;
    departmentId?: string;
    status?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }) {
    const page = params.page || PAGINATION_DEFAULTS.PAGE;
    const limit = Math.min(params.limit || PAGINATION_DEFAULTS.LIMIT, PAGINATION_DEFAULTS.MAX_LIMIT);
    const skip = (page - 1) * limit;

    const where: Prisma.CourseWhereInput = { deletedAt: null };

    if (params.search) {
      where.OR = [
        { name: { contains: params.search, mode: 'insensitive' } },
        { code: { contains: params.search, mode: 'insensitive' } },
      ];
    }

    if (params.departmentId) {
      where.departmentId = params.departmentId;
    }

    if (params.status) {
      where.status = params.status as any;
    }

    const orderBy: Prisma.CourseOrderByWithRelationInput = {};
    if (params.sortBy) {
      orderBy[params.sortBy as keyof Prisma.CourseOrderByWithRelationInput] = params.sortOrder || 'desc';
    } else {
      orderBy.createdAt = 'desc';
    }

    const [data, total] = await Promise.all([
      prisma.course.findMany({
        where,
        include: { department: true, semester: true },
        orderBy,
        skip,
        take: limit,
      }),
      prisma.course.count({ where }),
    ]);

    return {
      data,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async findById(id: string) {
    return prisma.course.findFirst({
      where: { id, deletedAt: null },
      include: { department: true, semester: true },
    });
  }

  async findByCode(code: string) {
    return prisma.course.findFirst({
      where: { code, deletedAt: null },
    });
  }

  async create(data: Prisma.CourseCreateInput) {
    return prisma.course.create({ data });
  }

  async update(id: string, data: Prisma.CourseUpdateInput) {
    return prisma.course.update({
      where: { id },
      data,
    });
  }

  async softDelete(id: string) {
    return prisma.course.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async restore(id: string) {
    return prisma.course.update({
      where: { id },
      data: { deletedAt: null },
    });
  }

  async countDependentSubjects(courseId: string) {
    return prisma.subject.count({
      where: { courseId, deletedAt: null },
    });
  }
}
