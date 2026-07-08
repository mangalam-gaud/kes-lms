import { prisma } from '../../config/database';
import type { Prisma } from '@prisma/client';

const chapterInclude = {
  subject: true,
  topics: true,
} satisfies Prisma.ChapterInclude;

export class ChapterRepository {
  async findAll(query: {
    page?: number;
    limit?: number;
    search?: string;
    subjectId?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const where: Prisma.ChapterWhereInput = {};

    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    if (query.subjectId) {
      where.subjectId = query.subjectId;
    }

    const orderBy: Prisma.ChapterOrderByWithRelationInput = {};
    if (query.sortBy) {
      orderBy[query.sortBy as keyof Prisma.ChapterOrderByWithRelationInput] = query.sortOrder || 'asc';
    } else {
      orderBy.orderNumber = 'asc';
    }

    const [data, total] = await Promise.all([
      prisma.chapter.findMany({
        where,
        include: { subject: true },
        skip,
        take: limit,
        orderBy,
      }),
      prisma.chapter.count({ where }),
    ]);

    return { data, total, page, limit };
  }

  async findById(id: string) {
    return prisma.chapter.findUnique({
      where: { id },
      include: chapterInclude,
    });
  }

  async create(data: Prisma.ChapterCreateInput) {
    return prisma.chapter.create({ data });
  }

  async update(id: string, data: Prisma.ChapterUpdateInput) {
    return prisma.chapter.update({
      where: { id },
      data,
      include: { subject: true },
    });
  }

  async delete(id: string) {
    return prisma.chapter.delete({ where: { id } });
  }

  async reorder(items: { id: string; orderNumber: number }[]) {
    const updates = items.map((item) =>
      prisma.chapter.update({
        where: { id: item.id },
        data: { orderNumber: item.orderNumber },
      })
    );
    return prisma.$transaction(updates);
  }

  async findMaxOrder(subjectId: string): Promise<number> {
    const last = await prisma.chapter.findFirst({
      where: { subjectId },
      orderBy: { orderNumber: 'desc' },
      select: { orderNumber: true },
    });
    return last?.orderNumber ?? 0;
  }

  async findByNameAndSubject(name: string, subjectId: string, excludeId?: string) {
    return prisma.chapter.findFirst({
      where: {
        name,
        subjectId,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
    });
  }
}
