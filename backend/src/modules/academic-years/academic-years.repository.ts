import { prisma } from '../../config/database';
import { BaseRepository } from '../../repositories/base.repository';

export class AcademicYearRepository extends BaseRepository {
  protected delegate = prisma.academicYear;

  async findAll(params: {
    search?: string;
    status?: string;
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }) {
    const { search, status, page, limit, sortBy, sortOrder } = params;
    const where: any = {};

    if (search) {
      where.name = { contains: search, mode: 'insensitive' };
    }
    if (status) {
      where.status = status;
    }

    return this.findMany({
      where,
      include: { department: true },
      orderBy: sortBy ? { [sortBy]: sortOrder || 'desc' } : undefined,
      page,
      limit,
    });
  }

  async findByStatus(status: string) {
    return prisma.academicYear.findMany({ where: { status: status as any } });
  }

  async findByName(name: string, excludeId?: string) {
    const where: any = { name };
    if (excludeId) {
      where.id = { not: excludeId };
    }
    return prisma.academicYear.findFirst({ where });
  }
}
