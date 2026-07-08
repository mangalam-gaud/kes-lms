import { Router } from 'express';
import { PWAController } from './controller';
import { authenticate, authorize } from '../../middleware/auth';

const router = Router();
const ctrl = new PWAController();

router.get('/vapid-key', ctrl.getVapidKey.bind(ctrl));
router.post('/subscribe', authenticate, ctrl.subscribe.bind(ctrl));
router.post('/unsubscribe', authenticate, ctrl.unsubscribe.bind(ctrl));
router.get('/subscriptions', authenticate, ctrl.getSubscriptions.bind(ctrl));

router.post('/events', authenticate, ctrl.trackEvent.bind(ctrl));

router.get('/analytics', authenticate, authorize('ADMIN'), ctrl.getAnalytics.bind(ctrl));

router.post('/send', authenticate, authorize('ADMIN'), ctrl.sendPush.bind(ctrl));

router.get('/preferences', authenticate, ctrl.getPreferences.bind(ctrl));
router.put('/preferences', authenticate, ctrl.updatePreferences.bind(ctrl));

export default router;
