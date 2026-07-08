import { Request, Response, NextFunction } from 'express';
import { PWAService } from './service';
import { pushSubscribeSchema, trackEventSchema, pushSendSchema } from './validators';
import { env } from '../../config/env';

const service = new PWAService();

export class PWAController {
  async subscribe(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const data = pushSubscribeSchema.parse(req.body);
      const sub = await service.subscribe(user.id, data);
      res.status(201).json({ success: true, data: sub });
    } catch (err) { next(err); }
  }

  async unsubscribe(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const { endpoint } = req.body;
      await service.unsubscribe(user.id, endpoint);
      res.json({ success: true, message: 'Unsubscribed' });
    } catch (err) { next(err); }
  }

  async getSubscriptions(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const subs = await service.getUserSubscriptions(user.id);
      res.json({ success: true, data: subs });
    } catch (err) { next(err); }
  }

  async trackEvent(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const data = trackEventSchema.parse(req.body);
      const event = await service.trackEvent({ userId: user?.id, ...data });
      res.status(201).json({ success: true, data: event });
    } catch (err) { next(err); }
  }

  async getAnalytics(_req: Request, res: Response, next: NextFunction) {
    try {
      const analytics = await service.getAnalytics();
      res.json({ success: true, data: analytics });
    } catch (err) { next(err); }
  }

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
      const prefs = await service.updatePreferences(user.id, req.body);
      res.json({ success: true, data: prefs });
    } catch (err) { next(err); }
  }

  async sendPush(req: Request, res: Response, next: NextFunction) {
    try {
      const data = pushSendSchema.parse(req.body);
      const result = await service.sendPush(data);
      res.json({ success: true, data: result });
    } catch (err) { next(err); }
  }

  async getVapidKey(_req: Request, res: Response) {
    res.json({ success: true, data: { publicKey: env.vapidPublicKey } });
  }
}
