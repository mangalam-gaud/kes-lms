import { prisma } from '../../config/database';
import type { Prisma } from '@prisma/client';

export class LearningOutcomeRepository {
  async findAll(query: {
    page?: number;
    limit?: number;
    search?: string;
    topicId?: string;
  }) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const where: Prisma.LearningOutcomeWhereInput = {};

    if (query.search) {
      where.description = { contains: query.search, mode: 'insensitive' };
    }

    if (query.topicId) {
      where.topicId = query.topicId;
    }

    const [data, total] = await Promise.all([
      prisma.learningOutcome.findMany({
        where,
        include: { topic: true },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.learningOutcome.count({ where }),
    ]);

    return { data, total, page, limit };
  }

  async findById(id: string) {
    return prisma.learningOutcome.findUnique({
      where: { id },
      include: { topic: true },
    });
  }

  async create(data: Prisma.LearningOutcomeCreateInput) {
    return prisma.learningOutcome.create({ data });
  }

  async update(id: string, data: Prisma.LearningOutcomeUpdateInput) {
    return prisma.learningOutcome.update({
      where: { id },
      data,
      include: { topic: true },
    });
  }

  async delete(id: string) {
    return prisma.learningOutcome.delete({ where: { id } });
  }
}
