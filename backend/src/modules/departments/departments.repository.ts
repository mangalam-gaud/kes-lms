import { BaseRepository } from '../../repositories/base.repository';
import { prisma } from '../../config/database';
import { Prisma } from '@prisma/client';

export class DepartmentRepository extends BaseRepository {
  protected delegate = prisma.department;

  async findAll(query: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }) {
    const where: Prisma.DepartmentWhereInput = { deletedAt: null };

    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { code: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    if (query.status) {
      where.status = query.status as any;
    }

    const orderBy: any = {};
    orderBy[query.sortBy || 'createdAt'] = query.sortOrder || 'desc';

    return this.findMany({
      where,
      include: { institute: true },
      orderBy,
      page: query.page,
      limit: query.limit,
    });
  }

  async findById(id: string) {
    return this.delegate.findUnique({
      where: { id, deletedAt: null },
      include: { institute: true },
    });
  }

  async create(data: Prisma.DepartmentCreateInput) {
    return this.delegate.create({ data, include: { institute: true } });
  }

  async update(id: string, data: Prisma.DepartmentUpdateInput) {
    return this.delegate.update({
      where: { id },
      data,
      include: { institute: true },
    });
  }

  async softDelete(id: string) {
    return this.delegate.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async restore(id: string) {
    return this.delegate.update({
      where: { id },
      data: { deletedAt: null },
    });
  }

  async findByCode(code: string) {
    return this.delegate.findUnique({ where: { code } });
  }
}
