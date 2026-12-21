import { PWARepository } from './repository';
import { env } from '../../config/env';
import webPush from 'web-push';

const repo = new PWARepository();

let vapidConfigured = false;
if (env.vapidPublicKey && env.vapidPrivateKey) {
  try {
    webPush.setVapidDetails(env.vapidSubject, env.vapidPublicKey, env.vapidPrivateKey);
    vapidConfigured = true;
  } catch {
    // Ignore invalid placeholder VAPID keys in local environments
  }
}

export class PWAService {
  async subscribe(userId: string, data: { endpoint: string; p256dh: string; auth: string; userAgent?: string }) {
    return repo.createSubscription(userId, data);
  }

  async unsubscribe(userId: string, endpoint: string) {
    return repo.deleteSubscription(userId, endpoint);
  }

  async getUserSubscriptions(userId: string) {
    return repo.getUserSubscriptions(userId);
  }

  async trackEvent(data: { userId?: string; eventType: string; metadata?: any }) {
    return repo.trackEvent(data);
  }

  async getAnalytics() {
    return repo.getAnalytics();
  }

  async getPreferences(userId: string) {
    const prefs = await repo.getUserPreferences(userId);
    return prefs || {
      emailNotifications: true,
      pushNotifications: true,
      assignmentAlerts: true,
      examAlerts: true,
      attendanceAlerts: true,
      generalAnnouncements: true,
    };
  }

  async updatePreferences(userId: string, data: any) {
    return repo.updateUserPreferences(userId, data);
  }

  async sendPush(data: { title: string; body: string; url?: string; userIds?: string[] }) {
    if (!vapidConfigured) {
      return { sent: 0, failed: 0, total: 0 };
    }
    let subscriptions: any[];
    if (data.userIds && data.userIds.length > 0) {
      const results = await Promise.all(data.userIds.map(uid => repo.getUserSubscriptions(uid)));
      subscriptions = results.flat();
    } else {
      subscriptions = await repo.getAllSubscriptions();
    }

    const results: { endpoint: string; success: boolean; error?: string }[] = [];
    for (const sub of subscriptions) {
      try {
        await webPush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          JSON.stringify({ title: data.title, body: data.body, url: data.url }),
        );
        results.push({ endpoint: sub.endpoint, success: true });
      } catch (err: any) {
        if (err.statusCode === 410 || err.statusCode === 404) {
          await repo.deleteSubscription(sub.userId, sub.endpoint);
        }
        results.push({ endpoint: sub.endpoint, success: false, error: err.message });
      }
    }
    return { sent: results.filter(r => r.success).length, failed: results.filter(r => !r.success).length, total: subscriptions.length };
  }
}
