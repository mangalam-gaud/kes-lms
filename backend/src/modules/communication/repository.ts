import { prisma } from '../../config/database';
import { Prisma, NoticeStatus } from '@prisma/client';

const noticeInclude = {
  postedBy: { select: { id: true, username: true } },
  attachments: true,
};

export class CommunicationRepository {
  // ─── Notices ────────────────────────────────────────────────
  async findAllNotices(query: any) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: Prisma.NoticeWhereInput = { deletedAt: null };

    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
      ];
    }
    if (query.category) where.category = query.category;
    if (query.priority) where.priority = query.priority;
    if (query.status) where.status = query.status as NoticeStatus;
    if (query.targetAudience) where.targetAudience = query.targetAudience;
    if (query.dateFrom || query.dateTo) {
      where.createdAt = {
        ...(query.dateFrom ? { gte: new Date(query.dateFrom) } : {}),
        ...(query.dateTo ? { lte: new Date(query.dateTo) } : {}),
      };
    }

    const orderBy: Prisma.NoticeOrderByWithRelationInput = {};
    const sortBy = query.sortBy || 'createdAt';
    const sortOrder = query.sortOrder || 'desc';
    const sortableFields = ['title', 'priority', 'publishAt', 'createdAt', 'status'];
    if (sortableFields.includes(sortBy)) {
      (orderBy as any)[sortBy] = sortOrder;
    } else {
      orderBy.createdAt = 'desc';
    }

    const [data, total] = await Promise.all([
      prisma.notice.findMany({ where, include: noticeInclude, skip, take: limit, orderBy }),
      prisma.notice.count({ where }),
    ]);

    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async findNoticeById(id: string) {
    return prisma.notice.findUnique({ where: { id }, include: noticeInclude });
  }

  async createNotice(data: Prisma.NoticeCreateInput) {
    return prisma.notice.create({ data, include: noticeInclude });
  }

  async updateNotice(id: string, data: Prisma.NoticeUpdateInput) {
    return prisma.notice.update({ where: { id }, data, include: noticeInclude });
  }

  async softDeleteNotice(id: string) {
    return prisma.notice.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  async getActiveNotices() {
    const now = new Date();
    return prisma.notice.findMany({
      where: {
        deletedAt: null,
        status: 'PUBLISHED',
        publishAt: { lte: now },
        OR: [{ expiresAt: null }, { expiresAt: { gte: now } }],
      },
      include: noticeInclude,
      orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async getExpiredNotices() {
    const now = new Date();
    return prisma.notice.findMany({
      where: { deletedAt: null, expiresAt: { lte: now }, status: 'PUBLISHED' },
      include: noticeInclude,
    });
  }

  async markNoticesExpired() {
    const now = new Date();
    return prisma.notice.updateMany({
      where: { deletedAt: null, status: 'PUBLISHED', expiresAt: { lte: now } },
      data: { status: 'EXPIRED' as NoticeStatus },
    });
  }

  async publishScheduledNotices() {
    const now = new Date();
    return prisma.notice.updateMany({
      where: { deletedAt: null, status: 'SCHEDULED', publishAt: { lte: now } },
      data: { status: 'PUBLISHED' as NoticeStatus },
    });
  }

  // ─── Notifications ──────────────────────────────────────────
  async findAllNotifications(userId: string, query: any) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: Prisma.NotificationWhereInput = { userId };

    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { message: { contains: query.search, mode: 'insensitive' } },
      ];
    }
    if (query.type) where.type = query.type;
    if (query.status) where.status = query.status;
    if (query.dateFrom || query.dateTo) {
      where.createdAt = {
        ...(query.dateFrom ? { gte: new Date(query.dateFrom) } : {}),
        ...(query.dateTo ? { lte: new Date(query.dateTo) } : {}),
      };
    }

    const [data, total, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.notification.count({ where }),
      prisma.notification.count({ where: { userId, status: 'UNREAD' } }),
    ]);

    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) }, unreadCount };
  }

  async findNotificationById(id: string) {
    return prisma.notification.findUnique({ where: { id } });
  }

  async createNotification(data: Prisma.NotificationCreateInput) {
    return prisma.notification.create({ data });
  }

  async markAsRead(id: string) {
    return prisma.notification.update({
      where: { id },
      data: { status: 'READ', readAt: new Date() },
    });
  }

  async markAllAsRead(userId: string) {
    return prisma.notification.updateMany({
      where: { userId, status: 'UNREAD' },
      data: { status: 'READ', readAt: new Date() },
    });
  }

  async deleteNotification(id: string) {
    return prisma.notification.delete({ where: { id } });
  }

  // ─── Preferences ────────────────────────────────────────────
  async getPreferences(userId: string) {
    const prefs = await prisma.notificationPreference.findUnique({ where: { userId } });
    if (!prefs) {
      return prisma.notificationPreference.create({
        data: { userId },
      });
    }
    return prefs;
  }

  async updatePreferences(userId: string, data: Prisma.NotificationPreferenceUpdateInput) {
    return prisma.notificationPreference.upsert({
      where: { userId },
      create: { userId, ...data } as any,
      update: data,
    });
  }

  // ─── Communication Logs ─────────────────────────────────────
  async findAllLogs(query: any) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: Prisma.CommunicationLogWhereInput = {};

    if (query.userId) where.userId = query.userId;
    if (query.action) where.action = { contains: query.action, mode: 'insensitive' };
    if (query.entity) where.entity = query.entity;
    if (query.channel) where.channel = query.channel;
    if (query.dateFrom || query.dateTo) {
      where.createdAt = {
        ...(query.dateFrom ? { gte: new Date(query.dateFrom) } : {}),
        ...(query.dateTo ? { lte: new Date(query.dateTo) } : {}),
      };
    }

    const [data, total] = await Promise.all([
      prisma.communicationLog.findMany({
        where,
        include: { user: { select: { id: true, username: true } } },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.communicationLog.count({ where }),
    ]);

    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async createLog(data: Prisma.CommunicationLogCreateInput) {
    return prisma.communicationLog.create({ data });
  }

  // ─── Announcement Banners ───────────────────────────────────
  async getActiveBanners() {
    const now = new Date();
    return prisma.announcementBanner.findMany({
      where: {
        isActive: true,
        OR: [{ expiresAt: null }, { expiresAt: { gte: now } }],
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getAllBanners() {
    return prisma.announcementBanner.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async createBanner(data: Prisma.AnnouncementBannerCreateInput) {
    return prisma.announcementBanner.create({ data });
  }

  async updateBanner(id: string, data: Prisma.AnnouncementBannerUpdateInput) {
    return prisma.announcementBanner.update({ where: { id }, data });
  }

  async deleteBanner(id: string) {
    return prisma.announcementBanner.delete({ where: { id } });
  }

  // ─── Emails ─────────────────────────────────────────────────
  async findAllEmails(query: any) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: Prisma.EmailWhereInput = {};

    if (query.status) where.status = query.status;
    if (query.search) {
      where.OR = [
        { subject: { contains: query.search, mode: 'insensitive' } },
        { recipient: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      prisma.email.findMany({
        where,
        include: { user: { select: { id: true, username: true } } },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.email.count({ where }),
    ]);

    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  // ─── Push Subscriptions ─────────────────────────────────────
  async getPushSubscriptions(userId: string) {
    return prisma.pushSubscription.findMany({ where: { userId } });
  }

  async addPushSubscription(userId: string, data: { endpoint: string; p256dh: string; auth: string; userAgent?: string }) {
    return prisma.pushSubscription.upsert({
      where: { userId_endpoint: { userId, endpoint: data.endpoint } },
      create: { userId, ...data },
      update: { p256dh: data.p256dh, auth: data.auth, userAgent: data.userAgent },
    });
  }

  async removePushSubscription(userId: string, endpoint: string) {
    return prisma.pushSubscription.delete({ where: { userId_endpoint: { userId, endpoint } } });
  }

  // ─── Analytics ──────────────────────────────────────────────
  async getAnalytics() {
    const [totalNotices, publishedNotices, scheduledNotices, totalNotifications, unreadNotifications, totalEmails, sentEmails, failedEmails] = await Promise.all([
      prisma.notice.count({ where: { deletedAt: null } }),
      prisma.notice.count({ where: { status: 'PUBLISHED', deletedAt: null } }),
      prisma.notice.count({ where: { status: 'SCHEDULED', deletedAt: null } }),
      prisma.notification.count(),
      prisma.notification.count({ where: { status: 'UNREAD' } }),
      prisma.email.count(),
      prisma.email.count({ where: { status: 'SENT' } }),
      prisma.email.count({ where: { status: 'FAILED' } }),
    ]);

    const readNotifications = await prisma.notification.count({ where: { status: 'READ' } });
    const pushSubs = await prisma.pushSubscription.count();
    const totalLogs = await prisma.communicationLog.count();

    return {
      totalNotices,
      publishedNotices,
      scheduledNotices,
      totalNotifications,
      unreadNotifications,
      readNotifications,
      readPercentage: totalNotifications > 0 ? Math.round((readNotifications / totalNotifications) * 100) : 0,
      unreadPercentage: totalNotifications > 0 ? Math.round((unreadNotifications / totalNotifications) * 100) : 0,
      totalEmails,
      sentEmails,
      failedEmails,
      emailDeliveryRate: totalEmails > 0 ? Math.round((sentEmails / totalEmails) * 100) : 0,
      pushSubscriptions: pushSubs,
      totalLogs,
    };
  }
}
