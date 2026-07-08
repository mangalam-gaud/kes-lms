import { prisma } from '../../config/database';
import { Prisma } from '@prisma/client';

const sessionInclude = {
  _count: { select: { messages: true } },
  provider: { select: { displayName: true, providerName: true } },
} as const;

const messageInclude = {
  session: { select: { id: true, title: true } },
} as const;

export class ChatRepository {
  async findSessionsByUser(userId: string, query: any) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: Prisma.AIChatSessionWhereInput = { userId };

    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { messages: { some: { message: { contains: query.search, mode: 'insensitive' } } } },
      ];
    }

    const orderBy: Prisma.AIChatSessionOrderByWithRelationInput = {};
    const sortBy = query.sortBy || 'updatedAt';
    const sortOrder = query.sortOrder || 'desc';
    (orderBy as any)[sortBy] = sortOrder;

    const [data, total] = await Promise.all([
      prisma.aIChatSession.findMany({
        where,
        include: sessionInclude,
        skip,
        take: limit,
        orderBy,
      }),
      prisma.aIChatSession.count({ where }),
    ]);

    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async findSessionById(id: string) {
    return prisma.aIChatSession.findUnique({
      where: { id },
      include: {
        messages: { orderBy: { createdAt: 'asc' } },
        provider: { select: { displayName: true } },
      },
    });
  }

  async createSession(data: any) {
    return prisma.aIChatSession.create({ data });
  }

  async updateSession(id: string, data: any) {
    return prisma.aIChatSession.update({ where: { id }, data });
  }

  async deleteSession(id: string) {
    return prisma.aIChatSession.delete({ where: { id } });
  }

  async createMessage(data: any) {
    return prisma.aIChatMessage.create({ data });
  }

  async getSessionMessageCount(sessionId: string) {
    return prisma.aIChatMessage.count({ where: { sessionId } });
  }

  async deleteSessionMessages(sessionId: string) {
    return prisma.aIChatMessage.deleteMany({ where: { sessionId } });
  }

  async findMessagesBySession(sessionId: string) {
    return prisma.aIChatMessage.findMany({
      where: { sessionId },
      orderBy: { createdAt: 'asc' },
    });
  }

  async exportSession(sessionId: string) {
    const session = await prisma.aIChatSession.findUnique({
      where: { id: sessionId },
      include: {
        messages: { orderBy: { createdAt: 'asc' } },
      },
    });
    return session;
  }

  async findAllSessions(query: any) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: Prisma.AIChatSessionWhereInput = {};

    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { messages: { some: { message: { contains: query.search, mode: 'insensitive' } } } },
      ];
    }

    const [data, total] = await Promise.all([
      prisma.aIChatSession.findMany({
        where,
        include: {
          _count: { select: { messages: true } },
          user: { select: { id: true, username: true } },
          provider: { select: { displayName: true } },
        },
        skip,
        take: limit,
        orderBy: { updatedAt: 'desc' },
      }),
      prisma.aIChatSession.count({ where }),
    ]);

    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async getChatHistory(query: any) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: Prisma.AIChatMessageWhereInput = {};

    if (query.search) {
      where.message = { contains: query.search, mode: 'insensitive' };
    }
    if (query.dateFrom || query.dateTo) {
      where.createdAt = {
        ...(query.dateFrom ? { gte: new Date(query.dateFrom) } : {}),
        ...(query.dateTo ? { lte: new Date(query.dateTo) } : {}),
      };
    }

    const [data, total] = await Promise.all([
      prisma.aIChatMessage.findMany({
        where,
        include: messageInclude,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.aIChatMessage.count({ where }),
    ]);

    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }
}
