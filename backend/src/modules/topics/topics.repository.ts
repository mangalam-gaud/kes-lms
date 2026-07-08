import { prisma } from '../../config/database';
import type { Prisma } from '@prisma/client';

const topicInclude = {
  chapter: true,
  learningOutcomes: true,
} satisfies Prisma.TopicInclude;

export class TopicRepository {
  async findAll(query: {
    page?: number;
    limit?: number;
    search?: string;
    chapterId?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const where: Prisma.TopicWhereInput = {};

    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    if (query.chapterId) {
      where.chapterId = query.chapterId;
    }

    const orderBy: Prisma.TopicOrderByWithRelationInput = {};
    if (query.sortBy) {
      orderBy[query.sortBy as keyof Prisma.TopicOrderByWithRelationInput] = query.sortOrder || 'asc';
    } else {
      orderBy.orderNumber = 'asc';
    }

    const [data, total] = await Promise.all([
      prisma.topic.findMany({
        where,
        include: { chapter: true },
        skip,
        take: limit,
        orderBy,
      }),
      prisma.topic.count({ where }),
    ]);

    return { data, total, page, limit };
  }

  async findById(id: string) {
    return prisma.topic.findUnique({
      where: { id },
      include: topicInclude,
    });
  }

  async create(data: Prisma.TopicCreateInput) {
    return prisma.topic.create({ data });
  }

  async update(id: string, data: Prisma.TopicUpdateInput) {
    return prisma.topic.update({
      where: { id },
      data,
      include: { chapter: true },
    });
  }

  async delete(id: string) {
    return prisma.topic.delete({ where: { id } });
  }

  async reorder(items: { id: string; orderNumber: number }[]) {
    const updates = items.map((item) =>
      prisma.topic.update({
        where: { id: item.id },
        data: { orderNumber: item.orderNumber },
      })
    );
    return prisma.$transaction(updates);
  }

  async findMaxOrder(chapterId: string): Promise<number> {
    const last = await prisma.topic.findFirst({
      where: { chapterId },
      orderBy: { orderNumber: 'desc' },
      select: { orderNumber: true },
    });
    return last?.orderNumber ?? 0;
  }

  async findByNameAndChapter(name: string, chapterId: string, excludeId?: string) {
    return prisma.topic.findFirst({
      where: {
        name,
        chapterId,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
    });
  }
}
