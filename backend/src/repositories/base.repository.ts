import { PrismaClient } from '@prisma/client';
import { prisma } from '../config/database';
import { PAGINATION_DEFAULTS } from '../constants';

export abstract class BaseRepository {
  protected prisma: PrismaClient;

  constructor() {
    this.prisma = prisma;
  }

  async findById(id: string, include?: any) {
    return (this as any).delegate.findUnique({ where: { id }, include });
  }

  async findMany(params: {
    where?: any;
    include?: any;
    orderBy?: any;
    page?: number;
    limit?: number;
  }) {
    const page = params.page || PAGINATION_DEFAULTS.PAGE;
    const limit = Math.min(params.limit || PAGINATION_DEFAULTS.LIMIT, PAGINATION_DEFAULTS.MAX_LIMIT);
    const skip = (page - 1) * limit;
    const delegate = (this as any).delegate;

    const [data, total] = await Promise.all([
      delegate.findMany({
        where: params.where,
        include: params.include,
        orderBy: params.orderBy || { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      delegate.count({ where: params.where }),
    ]);

    return {
      data,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async create(data: any, include?: any) {
    const delegate = (this as any).delegate;
    return delegate.create({ data, include });
  }

  async update(id: string, data: any, include?: any) {
    const delegate = (this as any).delegate;
    return delegate.update({ where: { id }, data, include });
  }

  async delete(id: string) {
    const delegate = (this as any).delegate;
    return delegate.delete({ where: { id } });
  }

  async softDelete(id: string) {
    const delegate = (this as any).delegate;
    return delegate.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  async count(where?: any) {
    const delegate = (this as any).delegate;
    return delegate.count({ where });
  }
}
