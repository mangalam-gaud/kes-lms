import { prisma } from '../../config/database';
import { Prisma } from '@prisma/client';

const downloadInclude = {
  user: { select: { id: true, name: true, email: true } },
  resource: { select: { id: true, title: true, fileName: true, fileType: true } },
  recording: { select: { id: true, fileName: true, lecture: { select: { id: true, title: true } } } },
};

export class DownloadRepository {
  async findAll(query: any) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: Prisma.DownloadWhereInput = {};

    if (query.userId) where.userId = query.userId;
    if (query.fileType) where.fileType = { contains: query.fileType, mode: 'insensitive' };
    if (query.search) {
      where.OR = [
        { fileName: { contains: query.search, mode: 'insensitive' } },
        { resource: { title: { contains: query.search, mode: 'insensitive' } } },
        { recording: { fileName: { contains: query.search, mode: 'insensitive' } } },
      ];
    }

    const orderBy: Prisma.DownloadOrderByWithRelationInput = {};
    const sortBy = query.sortBy || 'downloadedAt';
    const sortOrder = query.sortOrder || 'desc';
    if (['downloadedAt', 'fileSize', 'fileType'].includes(sortBy)) {
      (orderBy as any)[sortBy] = sortOrder;
    } else {
      orderBy.downloadedAt = 'desc';
    }

    const [data, total] = await Promise.all([
      prisma.download.findMany({ where, include: downloadInclude, skip, take: limit, orderBy }),
      prisma.download.count({ where }),
    ]);

    const paginationMeta = { page, limit, total, totalPages: Math.ceil(total / limit) };
    return { data, meta: paginationMeta };
  }

  async findById(id: string) {
    return prisma.download.findUnique({ where: { id }, include: downloadInclude });
  }

  async findByUser(userId: string) {
    return prisma.download.findMany({ where: { userId }, include: downloadInclude, orderBy: { downloadedAt: 'desc' } });
  }

  async create(data: Prisma.DownloadCreateInput) {
    return prisma.download.create({ data, include: downloadInclude });
  }

  async logDownload(userId: string, data: { resourceId?: string; recordingId?: string; fileName: string; filePath: string; fileSize: number; fileType: string }) {
    return prisma.download.create({
      data: { userId, ...data },
      include: downloadInclude,
    });
  }

  async deleteById(id: string): Promise<any> {
    return prisma.download.delete({ where: { id } });
  }
}
