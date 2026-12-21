import { prisma } from '../../config/database';
import { Prisma, AIProviderStatus, KnowledgeType, KnowledgeStatus } from '@prisma/client';

const providerInclude = {
  _count: { select: { sessions: true, events: true } },
} as const;

export class AIRepository {
  async findAllProviders(query: any) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: Prisma.AIProviderWhereInput = {};

    if (query.search) {
      where.OR = [
        { providerName: { contains: query.search, mode: 'insensitive' } },
        { displayName: { contains: query.search, mode: 'insensitive' } },
      ];
    }
    if (query.status && query.status !== 'ALL') {
      where.status = query.status as AIProviderStatus;
    }

    const orderBy: Prisma.AIProviderOrderByWithRelationInput = {};
    const sortBy = query.sortBy || 'priority';
    const sortOrder = query.sortOrder || 'asc';
    (orderBy as any)[sortBy] = sortOrder;

    const [data, total] = await Promise.all([
      prisma.aIProvider.findMany({ where, include: providerInclude, skip, take: limit, orderBy }),
      prisma.aIProvider.count({ where }),
    ]);

    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async findProviderById(id: string) {
    return prisma.aIProvider.findUnique({
      where: { id },
      include: {
        events: { orderBy: { createdAt: 'desc' }, take: 50 },
        _count: { select: { sessions: true } },
      },
    });
  }

  async findProviderByName(name: string) {
    return prisma.aIProvider.findUnique({ where: { providerName: name } });
  }

  async createProvider(data: any) {
    return prisma.aIProvider.create({ data });
  }

  async updateProvider(id: string, data: any) {
    return prisma.aIProvider.update({ where: { id }, data });
  }

  async deleteProvider(id: string) {
    return prisma.aIProvider.delete({ where: { id } });
  }

  async findActiveProvider() {
    return prisma.aIProvider.findFirst({
      where: { isActive: true, status: AIProviderStatus.ACTIVE, isEnabled: true },
      orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }],
    });
  }

  async countActiveProviders() {
    return prisma.aIProvider.count({
      where: { isActive: true, isEnabled: true, status: AIProviderStatus.ACTIVE },
    });
  }

  async findAllForFamilyCount() {
    return prisma.aIProvider.findMany({
      select: { id: true, providerName: true, baseUrl: true },
    });
  }

  async deactivateAllProviders() {
    return prisma.aIProvider.updateMany({
      where: { isActive: true },
      data: { isActive: false },
    });
  }

  async activateProvider(id: string) {
    return prisma.aIProvider.update({
      where: { id },
      data: { isActive: true, isEnabled: true, status: AIProviderStatus.ACTIVE, failureCount: 0 },
    });
  }

  async markProviderUsed(id: string) {
    return prisma.aIProvider.update({
      where: { id },
      data: { lastUsedAt: new Date() },
    });
  }

  async updateProviderStatus(id: string, status: AIProviderStatus, failureCount?: number) {
    const data: any = { status, lastHealthCheck: new Date() };
    if (failureCount !== undefined) data.failureCount = failureCount;
    return prisma.aIProvider.update({ where: { id }, data });
  }

  async createEvent(providerId: string, eventType: string, message?: string) {
    return prisma.aIProviderEvent.create({
      data: { providerId, eventType: eventType as any, message },
    });
  }

  async findAllKnowledge(query: any) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: Prisma.AIKnowledgeWhereInput = {};

    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { fileName: { contains: query.search, mode: 'insensitive' } },
      ];
    }
    if (query.type && query.type !== 'ALL') where.type = query.type as KnowledgeType;
    if (query.status && query.status !== 'ALL') where.status = query.status as KnowledgeStatus;
    if (query.teacherId) where.teacherId = query.teacherId;

    const [data, total] = await Promise.all([
      prisma.aIKnowledge.findMany({
        where,
        include: { _count: { select: { chunks: true } } },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.aIKnowledge.count({ where }),
    ]);

    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async findKnowledgeById(id: string) {
    return prisma.aIKnowledge.findUnique({
      where: { id },
      include: { chunks: { orderBy: { chunkIndex: 'asc' } } },
    });
  }

  async createKnowledge(data: any) {
    return prisma.aIKnowledge.create({ data });
  }

  async updateKnowledgeStatus(id: string, status: KnowledgeStatus, content?: string) {
    const data: any = { status };
    if (content !== undefined) data.content = content;
    return prisma.aIKnowledge.update({ where: { id }, data });
  }

  async deleteKnowledge(id: string) {
    return prisma.aIKnowledge.delete({ where: { id } });
  }

  async saveChunks(knowledgeId: string, chunks: { content: string; chunkIndex: number; metadata?: any }[]) {
    if (chunks.length === 0) return;
    await prisma.aIKnowledgeChunk.createMany({
      data: chunks.map(c => ({ knowledgeId, content: c.content, chunkIndex: c.chunkIndex, metadata: c.metadata || null })),
    });
  }

  async searchChunks(query: string, limit: number = 5) {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    const chunks = await prisma.aIKnowledgeChunk.findMany({
      where: {
        knowledge: { status: KnowledgeStatus.READY },
      },
      include: {
        knowledge: { select: { id: true, title: true, type: true } },
      },
      take: 100,
    });

    const scored = chunks.map(chunk => {
      const lower = chunk.content.toLowerCase();
      const score = terms.reduce((s, term) => s + (lower.includes(term) ? 1 : 0), 0);
      return { chunk, score };
    });

    return scored
      .filter(s => s.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(s => ({
        content: s.chunk.content,
        chunkIndex: s.chunk.chunkIndex,
        knowledgeId: s.chunk.knowledgeId,
        knowledgeTitle: s.chunk.knowledge.title,
        knowledgeType: s.chunk.knowledge.type,
      }));
  }

  async getAnalytics() {
    const [
      totalProviders,
      activeProvider,
      totalChats,
      totalMessages,
      providerUsage,
      avgResponseTime,
      totalKnowledge,
      knowledgeByType,
      recentMessages,
    ] = await Promise.all([
      prisma.aIProvider.count(),
      prisma.aIProvider.findFirst({ where: { isActive: true }, select: { displayName: true } }),
      prisma.aIChatSession.count(),
      prisma.aIChatMessage.count(),
      prisma.aIChatSession.groupBy({ by: ['providerUsed'], _count: true }),
      prisma.aIChatMessage.aggregate({ _avg: { tokenCount: true } }),
      prisma.aIKnowledge.count(),
      prisma.aIKnowledge.groupBy({ by: ['type'], _count: true }),
      prisma.aIChatMessage.findMany({
        where: { role: 'user' },
        orderBy: { createdAt: 'desc' },
        take: 100,
        select: { message: true },
      }),
    ]);

    const questionCounts = new Map<string, number>();
    recentMessages.forEach(m => {
      const q = m.message.toLowerCase().trim().slice(0, 100);
      questionCounts.set(q, (questionCounts.get(q) || 0) + 1);
    });
    const topQuestions = [...questionCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([question, count]) => ({ question, count }));

    return {
      totalProviders,
      activeProvider: activeProvider?.displayName || null,
      totalChats,
      totalMessages,
      providerUsage: providerUsage.map(p => ({ providerName: p.providerUsed || 'unknown', count: p._count })),
      averageResponseTime: avgResponseTime._avg.tokenCount || 0,
      totalKnowledge,
      knowledgeByType: knowledgeByType.map(k => ({ type: k.type, count: k._count })),
      failedRequests: 0,
      topQuestions,
    };
  }

  async getKnowledgeAnalytics(teacherId?: string) {
    const where = teacherId ? { teacherId } : {};
    const [total, byType, byStatus] = await Promise.all([
      prisma.aIKnowledge.count({ where }),
      prisma.aIKnowledge.groupBy({ by: ['type'], where, _count: true }),
      prisma.aIKnowledge.groupBy({ by: ['status'], where, _count: true }),
    ]);
    return { total, byType, byStatus };
  }
}
