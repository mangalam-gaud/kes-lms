import { prisma } from '../../config/database';
import { PAGINATION_DEFAULTS } from '../../constants';
import { Prisma } from '@prisma/client';
import { HolidayQueryInput } from './validators';

export class HolidayRepository {
  async findAll(params: HolidayQueryInput) {
    const page = params.page || PAGINATION_DEFAULTS.PAGE;
    const limit = Math.min(params.limit || PAGINATION_DEFAULTS.LIMIT, PAGINATION_DEFAULTS.MAX_LIMIT);
    const skip = (page - 1) * limit;
    const where: Prisma.HolidayWhereInput = {};

    if (params.search) {
      where.OR = [
        { title: { contains: params.search, mode: 'insensitive' } },
        { description: { contains: params.search, mode: 'insensitive' } },
      ];
    }
    if (params.type) where.type = params.type as Prisma.EnumHolidayTypeFilter['equals'];
    if (params.status) where.status = params.status as Prisma.EnumHolidayStatusFilter['equals'];
    if (params.fromDate) where.startDate = { gte: new Date(params.fromDate) };
    if (params.toDate) where.endDate = { lte: new Date(params.toDate) };

    const orderBy: Prisma.HolidayOrderByWithRelationInput = {};
    if (params.sortBy) {
      (orderBy as Record<string, string>)[params.sortBy] = params.sortOrder || 'desc';
    } else {
      orderBy.startDate = 'asc';
    }

    const [data, total] = await Promise.all([
      prisma.holiday.findMany({ where, orderBy, skip, take: limit }),
      prisma.holiday.count({ where }),
    ]);

    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async findById(id: string) {
    return prisma.holiday.findUnique({ where: { id } });
  }

  async create(data: Prisma.HolidayCreateInput) {
    return prisma.holiday.create({ data });
  }

  async update(id: string, data: Prisma.HolidayUpdateInput) {
    return prisma.holiday.update({ where: { id }, data });
  }

  async delete(id: string) {
    return prisma.holiday.delete({ where: { id } });
  }

  async findOverlapping(startDate: Date, endDate: Date, excludeId?: string) {
    const where: Prisma.HolidayWhereInput = {
      status: 'ACTIVE',
      startDate: { lte: endDate },
      endDate: { gte: startDate },
    };
    if (excludeId) where.NOT = { id: excludeId };
    return prisma.holiday.findMany({ where, orderBy: { startDate: 'asc' } });
  }

  async findUpcoming(limit = 10) {
    return prisma.holiday.findMany({
      where: {
        status: 'ACTIVE',
        endDate: { gte: new Date() },
      },
      orderBy: { startDate: 'asc' },
      take: limit,
    });
  }
}
