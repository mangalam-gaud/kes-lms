import { prisma } from '../../config/database';

export class PWARepository {
  async createSubscription(userId: string, data: { endpoint: string; p256dh: string; auth: string; userAgent?: string }) {
    return prisma.pushSubscription.upsert({
      where: { userId_endpoint: { userId, endpoint: data.endpoint } },
      update: { p256dh: data.p256dh, auth: data.auth, userAgent: data.userAgent },
      create: { userId, ...data },
    });
  }

  async deleteSubscription(userId: string, endpoint: string) {
    return prisma.pushSubscription.deleteMany({ where: { userId, endpoint } });
  }

  async getUserSubscriptions(userId: string) {
    return prisma.pushSubscription.findMany({ where: { userId } });
  }

  async getAllSubscriptions() {
    return prisma.pushSubscription.findMany();
  }

  async trackEvent(data: { userId?: string; eventType: string; metadata?: any }) {
    return prisma.pWAEvent.create({ data: { userId: data.userId, eventType: data.eventType, metadata: data.metadata } });
  }

  async getAnalytics() {
    const [
      installCount, totalSubscriptions, lastWeekInstalls, lastWeekEvents, downloadsCount,
      eventAgg, recentEvents,
    ] = await Promise.all([
      prisma.pWAEvent.count({ where: { eventType: 'APP_INSTALLED' } }),
      prisma.pushSubscription.count(),
      prisma.pWAEvent.count({ where: { eventType: 'APP_INSTALLED', createdAt: { gte: new Date(Date.now() - 7 * 86400000) } } }),
      prisma.pWAEvent.count({ where: { createdAt: { gte: new Date(Date.now() - 7 * 86400000) } } }),
      prisma.download.count(),
      prisma.pWAEvent.groupBy({ by: ['eventType'], _count: { id: true }, orderBy: { _count: { id: 'desc' } } }),
      prisma.pWAEvent.findMany({ take: 20, orderBy: { createdAt: 'desc' }, include: { user: { select: { username: true } } } }),
    ]);

    return {
      installCount,
      totalSubscriptions,
      eventCounts: eventAgg.map(e => ({ eventType: e.eventType, count: e._count.id })),
      lastWeekInstallCount: lastWeekInstalls,
      lastWeekEventCount: lastWeekEvents,
      downloadsCount,
      recentEvents: recentEvents.map(e => ({ id: e.id, eventType: e.eventType, username: e.user?.username || null, metadata: e.metadata, createdAt: e.createdAt })),
    };
  }

  async getUserPreferences(userId: string) {
    return prisma.notificationPreference.findUnique({ where: { userId } });
  }

  async updateUserPreferences(userId: string, data: any) {
    return prisma.notificationPreference.upsert({
      where: { userId },
      update: data,
      create: { userId, ...data },
    });
  }
}
