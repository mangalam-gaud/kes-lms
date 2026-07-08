import { Request, Response, NextFunction } from 'express';
import { CommunicationService } from './service';
import {
  createNoticeSchema, updateNoticeSchema, noticeQuerySchema,
  notificationQuerySchema, preferenceSchema, exportQuerySchema,
  bannerSchema, pushSubscriptionSchema, communicationHistorySchema,
} from './validators';

const service = new CommunicationService();

export class CommunicationController {
  // ─── Notices ────────────────────────────────────────────────
  async listNotices(req: Request, res: Response, next: NextFunction) {
    try {
      const query = noticeQuerySchema.parse(req.query);
      const result = await service.listNotices(query);
      res.json({ success: true, data: result.data, meta: result.meta });
    } catch (err) { next(err); }
  }

  async getNotice(req: Request, res: Response, next: NextFunction) {
    try {
      const notice = await service.getNotice(req.params.id);
      res.json({ success: true, data: notice });
    } catch (err) { next(err); }
  }

  async createNotice(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createNoticeSchema.parse(req.body);
      const user = (req as any).user;
      const notice = await service.createNotice(data, user.id);
      res.status(201).json({ success: true, data: notice });
    } catch (err) { next(err); }
  }

  async updateNotice(req: Request, res: Response, next: NextFunction) {
    try {
      const data = updateNoticeSchema.parse(req.body);
      const user = (req as any).user;
      const notice = await service.updateNotice(req.params.id, data, user.id);
      res.json({ success: true, data: notice });
    } catch (err) { next(err); }
  }

  async publishNotice(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const notice = await service.publishNotice(req.params.id, user.id);
      res.json({ success: true, data: notice });
    } catch (err) { next(err); }
  }

  async scheduleNotice(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const { publishAt } = req.body;
      const notice = await service.scheduleNotice(req.params.id, publishAt, user.id);
      res.json({ success: true, data: notice });
    } catch (err) { next(err); }
  }

  async archiveNotice(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const notice = await service.archiveNotice(req.params.id, user.id);
      res.json({ success: true, data: notice });
    } catch (err) { next(err); }
  }

  async deleteNotice(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      await service.deleteNotice(req.params.id, user.id);
      res.json({ success: true, message: 'Notice deleted' });
    } catch (err) { next(err); }
  }

  async getActiveNotices(_req: Request, res: Response, next: NextFunction) {
    try {
      const notices = await service.getActiveNotices();
      res.json({ success: true, data: notices });
    } catch (err) { next(err); }
  }

  // ─── Notifications ──────────────────────────────────────────
  async listNotifications(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const query = notificationQuerySchema.parse(req.query);
      const result = await service.listNotifications(user.id, query);
      res.json({ success: true, data: result.data, meta: { ...result.meta, unreadCount: result.unreadCount } });
    } catch (err) { next(err); }
  }

  async markAsRead(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const notif = await service.markNotificationRead(req.params.id, user.id);
      res.json({ success: true, data: notif });
    } catch (err) { next(err); }
  }

  async markAllAsRead(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const result = await service.markAllNotificationsRead(user.id);
      res.json({ success: true, count: result.count });
    } catch (err) { next(err); }
  }

  async deleteNotification(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      await service.deleteNotification(req.params.id, user.id);
      res.json({ success: true, message: 'Notification deleted' });
    } catch (err) { next(err); }
  }

  // ─── Preferences ────────────────────────────────────────────
  async getPreferences(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const prefs = await service.getPreferences(user.id);
      res.json({ success: true, data: prefs });
    } catch (err) { next(err); }
  }

  async updatePreferences(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const data = preferenceSchema.parse(req.body);
      const prefs = await service.updatePreferences(user.id, data);
      res.json({ success: true, data: prefs });
    } catch (err) { next(err); }
  }

  // ─── Communication Logs ─────────────────────────────────────
  async listLogs(req: Request, res: Response, next: NextFunction) {
    try {
      const query = communicationHistorySchema.parse(req.query);
      const result = await service.listLogs(query);
      res.json({ success: true, data: result.data, meta: result.meta });
    } catch (err) { next(err); }
  }

  // ─── Announcement Banners ───────────────────────────────────
  async getActiveBanners(_req: Request, res: Response, next: NextFunction) {
    try {
      const banners = await service.getActiveBanners();
      res.json({ success: true, data: banners });
    } catch (err) { next(err); }
  }

  async listBanners(_req: Request, res: Response, next: NextFunction) {
    try {
      const banners = await service.listBanners();
      res.json({ success: true, data: banners });
    } catch (err) { next(err); }
  }

  async createBanner(req: Request, res: Response, next: NextFunction) {
    try {
      const data = bannerSchema.parse(req.body);
      const banner = await service.createBanner(data);
      res.status(201).json({ success: true, data: banner });
    } catch (err) { next(err); }
  }

  async updateBanner(req: Request, res: Response, next: NextFunction) {
    try {
      const data = bannerSchema.partial().parse(req.body);
      const banner = await service.updateBanner(req.params.id, data);
      res.json({ success: true, data: banner });
    } catch (err) { next(err); }
  }

  async deleteBanner(req: Request, res: Response, next: NextFunction) {
    try {
      await service.deleteBanner(req.params.id);
      res.json({ success: true, message: 'Banner deleted' });
    } catch (err) { next(err); }
  }

  // ─── Emails ─────────────────────────────────────────────────
  async listEmails(req: Request, res: Response, next: NextFunction) {
    try {
      const query = {
        page: Number(req.query.page) || 1,
        limit: Number(req.query.limit) || 20,
        status: req.query.status as string,
        search: req.query.search as string,
      };
      const result = await service.listEmails(query);
      res.json({ success: true, data: result.data, meta: result.meta });
    } catch (err) { next(err); }
  }

  // ─── Push Subscriptions ─────────────────────────────────────
  async getPushSubscriptions(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const subs = await service.getPushSubscriptions(user.id);
      res.json({ success: true, data: subs });
    } catch (err) { next(err); }
  }

  async addPushSubscription(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const data = pushSubscriptionSchema.parse(req.body);
      const sub = await service.addPushSubscription(user.id, data);
      res.status(201).json({ success: true, data: sub });
    } catch (err) { next(err); }
  }

  async removePushSubscription(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const { endpoint } = req.body;
      await service.removePushSubscription(user.id, endpoint);
      res.json({ success: true, message: 'Subscription removed' });
    } catch (err) { next(err); }
  }

  // ─── Analytics ──────────────────────────────────────────────
  async getAnalytics(_req: Request, res: Response, next: NextFunction) {
    try {
      const analytics = await service.getAnalytics();
      res.json({ success: true, data: analytics });
    } catch (err) { next(err); }
  }

  // ─── Export ─────────────────────────────────────────────────
  async exportNotices(req: Request, res: Response, next: NextFunction) {
    try {
      const query = exportQuerySchema.parse(req.query);
      const data = await service.exportNotices(query);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }
}
