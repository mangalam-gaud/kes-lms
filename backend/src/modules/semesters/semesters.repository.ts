import { prisma } from '../../config/database';
import { BaseRepository } from '../../repositories/base.repository';

export class SemesterRepository extends BaseRepository {
  protected delegate = prisma.semester;

  async findAll(params: {
    search?: string;
    status?: string;
    academicYearId?: string;
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }) {
    const { search, status, academicYearId, page, limit, sortBy, sortOrder } = params;
    const where: any = {};

    if (search) {
      where.name = { contains: search, mode: 'insensitive' };
    }
    if (status) {
      where.status = status;
    }
    if (academicYearId) {
      where.academicYearId = academicYearId;
    }

    return this.findMany({
      where,
      include: { academicYear: true },
      orderBy: sortBy ? { [sortBy]: sortOrder || 'desc' } : undefined,
      page,
      limit,
    });
  }

  async findByName(name: string, excludeId?: string) {
    const where: any = { name };
    if (excludeId) {
      where.id = { not: excludeId };
    }
    return prisma.semester.findFirst({ where });
  }
}
