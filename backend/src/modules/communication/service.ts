import { CommunicationRepository } from './repository';
import { prisma } from '../../config/database';
import { BadRequestError, NotFoundError, ForbiddenError } from '../../utils/errors';
import { eventBus, EVENTS } from '../../events';
import { NoticeStatus, NotificationReadStatus, NotificationPriority } from '@prisma/client';

const repo = new CommunicationRepository();

export class CommunicationService {
  // ─── Notices ────────────────────────────────────────────────
  async listNotices(query: any) {
    return repo.findAllNotices(query);
  }

  async getNotice(id: string) {
    const notice = await repo.findNoticeById(id);
    if (!notice || notice.deletedAt) throw new NotFoundError('Notice not found');
    return notice;
  }

  async createNotice(data: any, userId: string) {
    const noticeData: any = {
      title: data.title,
      description: data.description,
      category: data.category,
      priority: data.priority || 'MEDIUM',
      status: (data.status || 'DRAFT') as NoticeStatus,
      targetAudience: data.targetAudience || 'ALL_USERS',
      targetIds: data.targetIds || null,
      publishAt: data.publishAt ? new Date(data.publishAt) : null,
      expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
    };

    if (userId) {
      noticeData.postedBy = { connect: { id: userId } };
    }

    const notice = await repo.createNotice(noticeData);

    await prisma.communicationLog.create({
      data: {
        userId,
        action: 'NOTICE_CREATED',
        entity: 'NOTICE',
        entityId: notice.id,
        channel: 'IN_APP',
        details: { title: data.title, category: data.category },
      },
    });

    if (data.status === 'PUBLISHED') {
      eventBus.emit(EVENTS.NOTICE_PUBLISHED, { noticeId: notice.id, title: data.title });
    }

    return notice;
  }

  async updateNotice(id: string, data: any, userId: string) {
    const existing = await repo.findNoticeById(id);
    if (!existing) throw new NotFoundError('Notice not found');

    const updateData: any = {};
    if (data.title) updateData.title = data.title;
    if (data.description) updateData.description = data.description;
    if (data.category) updateData.category = data.category;
    if (data.priority) updateData.priority = data.priority;
    if (data.status) updateData.status = data.status as NoticeStatus;
    if (data.targetAudience) updateData.targetAudience = data.targetAudience;
    if (data.targetIds !== undefined) updateData.targetIds = data.targetIds;
    if (data.publishAt !== undefined) updateData.publishAt = data.publishAt ? new Date(data.publishAt) : null;
    if (data.expiresAt !== undefined) updateData.expiresAt = data.expiresAt ? new Date(data.expiresAt) : null;

    const notice = await repo.updateNotice(id, updateData);

    await prisma.communicationLog.create({
      data: {
        userId,
        action: 'NOTICE_UPDATED',
        entity: 'NOTICE',
        entityId: id,
        channel: 'IN_APP',
        details: { changes: Object.keys(updateData) },
      },
    });

    if (data.status === 'PUBLISHED' && existing.status !== 'PUBLISHED') {
      eventBus.emit(EVENTS.NOTICE_PUBLISHED, { noticeId: id, title: existing.title });
    }

    return notice;
  }

  async publishNotice(id: string, userId: string) {
    const existing = await repo.findNoticeById(id);
    if (!existing) throw new NotFoundError('Notice not found');
    if (existing.status !== 'DRAFT' && existing.status !== 'SCHEDULED') {
      throw new BadRequestError('Only draft or scheduled notices can be published');
    }

    const notice = await repo.updateNotice(id, {
      status: 'PUBLISHED' as NoticeStatus,
      publishAt: existing.publishAt || new Date(),
    });

    await prisma.communicationLog.create({
      data: {
        userId,
        action: 'NOTICE_PUBLISHED',
        entity: 'NOTICE',
        entityId: id,
        channel: 'IN_APP',
        details: { title: existing.title },
      },
    });

    eventBus.emit(EVENTS.NOTICE_PUBLISHED, { noticeId: id, title: existing.title });

    return notice;
  }

  async scheduleNotice(id: string, publishAt: string, userId: string) {
    const existing = await repo.findNoticeById(id);
    if (!existing) throw new NotFoundError('Notice not found');

    const publishDate = new Date(publishAt);
    if (publishDate <= new Date()) throw new BadRequestError('Publish time must be in the future');

    const notice = await repo.updateNotice(id, {
      status: 'SCHEDULED' as NoticeStatus,
      publishAt: publishDate,
    });

    await prisma.communicationLog.create({
      data: {
        userId,
        action: 'NOTICE_SCHEDULED',
        entity: 'NOTICE',
        entityId: id,
        channel: 'IN_APP',
        details: { title: existing.title, publishAt: publishAt },
      },
    });

    return notice;
  }

  async archiveNotice(id: string, userId: string) {
    const existing = await repo.findNoticeById(id);
    if (!existing) throw new NotFoundError('Notice not found');

    const notice = await repo.updateNotice(id, { status: 'ARCHIVED' as NoticeStatus });

    await prisma.communicationLog.create({
      data: {
        userId,
        action: 'NOTICE_ARCHIVED',
        entity: 'NOTICE',
        entityId: id,
        channel: 'IN_APP',
      },
    });

    return notice;
  }

  async deleteNotice(id: string, userId: string) {
    const existing = await repo.findNoticeById(id);
    if (!existing) throw new NotFoundError('Notice not found');

    await repo.softDeleteNotice(id);

    await prisma.communicationLog.create({
      data: {
        userId,
        action: 'NOTICE_DELETED',
        entity: 'NOTICE',
        entityId: id,
        channel: 'IN_APP',
      },
    });

    return { message: 'Notice deleted' };
  }

  async getActiveNotices() {
    await repo.markNoticesExpired();
    await repo.publishScheduledNotices();
    return repo.getActiveNotices();
  }

  // ─── Notifications ──────────────────────────────────────────
  async listNotifications(userId: string, query: any) {
    return repo.findAllNotifications(userId, query);
  }

  async markNotificationRead(id: string, userId: string) {
    const notif = await repo.findNotificationById(id);
    if (!notif) throw new NotFoundError('Notification not found');
    if (notif.userId !== userId) throw new ForbiddenError('Not your notification');
    return repo.markAsRead(id);
  }

  async markAllNotificationsRead(userId: string) {
    return repo.markAllAsRead(userId);
  }

  async deleteNotification(id: string, userId: string) {
    const notif = await repo.findNotificationById(id);
    if (!notif) throw new NotFoundError('Notification not found');
    if (notif.userId !== userId) throw new ForbiddenError('Not your notification');
    return repo.deleteNotification(id);
  }

  async createAndSendNotification(data: { userId: string; title: string; message: string; type?: string; priority?: string; referenceType?: string; referenceId?: string; link?: string }) {
    return repo.createNotification({
      user: { connect: { id: data.userId } },
      title: data.title,
      message: data.message,
      type: data.type || 'INFORMATION',
      priority: (data.priority as NotificationPriority) || 'MEDIUM',
      referenceType: data.referenceType || null,
      referenceId: data.referenceId || null,
      link: data.link || null,
      status: 'UNREAD' as NotificationReadStatus,
    });
  }

  async broadcastNotification(data: { title: string; message: string; type?: string; priority?: string; userIds: string[] }) {
    const results = [];
    for (const userId of data.userIds) {
      const notif = await this.createAndSendNotification({
        userId,
        title: data.title,
        message: data.message,
        type: data.type,
        priority: data.priority,
      });
      results.push(notif);
    }
    return results;
  }

  // ─── Preferences ────────────────────────────────────────────
  async getPreferences(userId: string) {
    return repo.getPreferences(userId);
  }

  async updatePreferences(userId: string, data: any) {
    return repo.updatePreferences(userId, data);
  }

  // ─── Communication Logs ─────────────────────────────────────
  async listLogs(query: any) {
    return repo.findAllLogs(query);
  }

  // ─── Announcement Banners ───────────────────────────────────
  async getActiveBanners() {
    return repo.getActiveBanners();
  }

  async listBanners() {
    return repo.getAllBanners();
  }

  async createBanner(data: any) {
    const bannerData: any = {
      message: data.message,
      link: data.link || null,
      type: data.type || 'INFO',
      isActive: data.isActive ?? true,
      startsAt: data.startsAt ? new Date(data.startsAt) : null,
      expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
    };
    return repo.createBanner(bannerData);
  }

  async updateBanner(id: string, data: any) {
    const updateData: any = {};
    if (data.message) updateData.message = data.message;
    if (data.link !== undefined) updateData.link = data.link;
    if (data.type) updateData.type = data.type;
    if (data.isActive !== undefined) updateData.isActive = data.isActive;
    if (data.startsAt !== undefined) updateData.startsAt = data.startsAt ? new Date(data.startsAt) : null;
    if (data.expiresAt !== undefined) updateData.expiresAt = data.expiresAt ? new Date(data.expiresAt) : null;
    return repo.updateBanner(id, updateData);
  }

  async deleteBanner(id: string) {
    return repo.deleteBanner(id);
  }

  // ─── Emails ─────────────────────────────────────────────────
  async listEmails(query: any) {
    return repo.findAllEmails(query);
  }

  // ─── Push Subscriptions ─────────────────────────────────────
  async getPushSubscriptions(userId: string) {
    return repo.getPushSubscriptions(userId);
  }

  async addPushSubscription(userId: string, data: { endpoint: string; p256dh: string; auth: string; userAgent?: string }) {
    return repo.addPushSubscription(userId, data);
  }

  async removePushSubscription(userId: string, endpoint: string) {
    return repo.removePushSubscription(userId, endpoint);
  }

  // ─── Analytics ──────────────────────────────────────────────
  async getAnalytics() {
    return repo.getAnalytics();
  }

  // ─── Export ─────────────────────────────────────────────────
  async exportNotices(query: any) {
    const result = await repo.findAllNotices(query);
    return result.data;
  }

  // ─── Background Processing ──────────────────────────────────
  async processScheduledNotices() {
    const published = await repo.publishScheduledNotices();
    const expired = await repo.markNoticesExpired();
    return { published, expired };
  }
}
