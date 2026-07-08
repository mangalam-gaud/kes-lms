import { Router } from 'express';
import { CommunicationController } from './controller';
import { authenticate, authorize } from '../../middleware/auth';

const router = Router();
const ctrl = new CommunicationController();

// ─── Admin notices ────────────────────────────────────────────
router.get('/notices', authenticate, authorize('ADMIN'), ctrl.listNotices.bind(ctrl));
router.post('/notices', authenticate, authorize('ADMIN'), ctrl.createNotice.bind(ctrl));
router.get('/notices/export', authenticate, authorize('ADMIN'), ctrl.exportNotices.bind(ctrl));
router.get('/notices/active', authenticate, ctrl.getActiveNotices.bind(ctrl));
router.get('/notices/:id', authenticate, authorize('ADMIN'), ctrl.getNotice.bind(ctrl));
router.put('/notices/:id', authenticate, authorize('ADMIN'), ctrl.updateNotice.bind(ctrl));
router.delete('/notices/:id', authenticate, authorize('ADMIN'), ctrl.deleteNotice.bind(ctrl));
router.post('/notices/:id/publish', authenticate, authorize('ADMIN'), ctrl.publishNotice.bind(ctrl));
router.post('/notices/:id/schedule', authenticate, authorize('ADMIN'), ctrl.scheduleNotice.bind(ctrl));
router.post('/notices/:id/archive', authenticate, authorize('ADMIN'), ctrl.archiveNotice.bind(ctrl));

// ─── Teacher notices (also accessible by admin) ───────────────
router.get('/teacher/notices', authenticate, authorize('TEACHER', 'ADMIN'), ctrl.listNotices.bind(ctrl));
router.post('/teacher/notices', authenticate, authorize('TEACHER', 'ADMIN'), ctrl.createNotice.bind(ctrl));
router.get('/teacher/notices/:id', authenticate, authorize('TEACHER', 'ADMIN'), ctrl.getNotice.bind(ctrl));
router.put('/teacher/notices/:id', authenticate, authorize('TEACHER', 'ADMIN'), ctrl.updateNotice.bind(ctrl));
router.delete('/teacher/notices/:id', authenticate, authorize('TEACHER', 'ADMIN'), ctrl.deleteNotice.bind(ctrl));
router.post('/teacher/notices/:id/publish', authenticate, authorize('TEACHER', 'ADMIN'), ctrl.publishNotice.bind(ctrl));
router.post('/teacher/notices/:id/schedule', authenticate, authorize('TEACHER', 'ADMIN'), ctrl.scheduleNotice.bind(ctrl));
router.post('/teacher/notices/:id/archive', authenticate, authorize('TEACHER', 'ADMIN'), ctrl.archiveNotice.bind(ctrl));

// ─── Student notices ──────────────────────────────────────────
router.get('/student/notices', authenticate, authorize('STUDENT'), ctrl.getActiveNotices.bind(ctrl));

// ─── Notifications ────────────────────────────────────────────
router.get('/notifications', authenticate, ctrl.listNotifications.bind(ctrl));
router.put('/notifications/:id/read', authenticate, ctrl.markAsRead.bind(ctrl));
router.put('/notifications/read-all', authenticate, ctrl.markAllAsRead.bind(ctrl));
router.delete('/notifications/:id', authenticate, ctrl.deleteNotification.bind(ctrl));

// ─── Preferences ──────────────────────────────────────────────
router.get('/preferences', authenticate, ctrl.getPreferences.bind(ctrl));
router.put('/preferences', authenticate, ctrl.updatePreferences.bind(ctrl));

// ─── Communication History ────────────────────────────────────
router.get('/communication/history', authenticate, authorize('ADMIN'), ctrl.listLogs.bind(ctrl));
router.get('/communication/analytics', authenticate, authorize('ADMIN'), ctrl.getAnalytics.bind(ctrl));

// ─── Announcement Banners ─────────────────────────────────────
router.get('/banners/active', authenticate, ctrl.getActiveBanners.bind(ctrl));
router.get('/banners', authenticate, authorize('ADMIN'), ctrl.listBanners.bind(ctrl));
router.post('/banners', authenticate, authorize('ADMIN'), ctrl.createBanner.bind(ctrl));
router.put('/banners/:id', authenticate, authorize('ADMIN'), ctrl.updateBanner.bind(ctrl));
router.delete('/banners/:id', authenticate, authorize('ADMIN'), ctrl.deleteBanner.bind(ctrl));

// ─── Email Logs ───────────────────────────────────────────────
router.get('/emails', authenticate, authorize('ADMIN'), ctrl.listEmails.bind(ctrl));

// ─── Push Subscriptions ───────────────────────────────────────
router.get('/push-subscriptions', authenticate, ctrl.getPushSubscriptions.bind(ctrl));
router.post('/push-subscriptions', authenticate, ctrl.addPushSubscription.bind(ctrl));
router.delete('/push-subscriptions', authenticate, ctrl.removePushSubscription.bind(ctrl));

export default router;
