import { prisma } from '../../config/database';
import { Prisma } from '@prisma/client';
import { paginationMeta } from '../../dto/response.dto';

const resourceInclude = {
  subject: { select: { id: true, name: true, code: true } },
  teacher: { select: { id: true, firstName: true, lastName: true } },
};

export class ResourceRepository {
  async findAll(query: any) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: Prisma.ResourceWhereInput = {};

    if (!query.includeDeleted) {
      where.deletedAt = null;
    }

    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    if (query.subjectId) where.subjectId = query.subjectId;
    if (query.teacherId) where.teacherId = query.teacherId;

    const orderBy: Prisma.ResourceOrderByWithRelationInput = {};
    const sortBy = query.sortBy || 'createdAt';
    const sortOrder = query.sortOrder || 'desc';
    if (['title', 'createdAt', 'fileSize', 'fileType'].includes(sortBy)) {
      (orderBy as any)[sortBy] = sortOrder;
    } else {
      orderBy.createdAt = 'desc';
    }

    const [data, total] = await Promise.all([
      prisma.resource.findMany({ where, include: resourceInclude, skip, take: limit, orderBy }),
      prisma.resource.count({ where }),
    ]);

    return { data, meta: paginationMeta(page, limit, total) };
  }

  async findById(id: string) {
    return prisma.resource.findUnique({ where: { id }, include: resourceInclude });
  }

  async create(data: Prisma.ResourceCreateInput) {
    return prisma.resource.create({ data, include: resourceInclude });
  }

  async update(id: string, data: Prisma.ResourceUpdateInput) {
    return prisma.resource.update({ where: { id }, data, include: resourceInclude });
  }

  async softDelete(id: string) {
    return prisma.resource.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  async restore(id: string) {
    return prisma.resource.update({ where: { id }, data: { deletedAt: null } });
  }
}
