import { Router } from 'express';
import { LiveKitController } from './controller';
import { authenticate, authorize } from '../../middleware/auth';

const router = Router();
const controller = new LiveKitController();

// Public webhook endpoint (verified via LiveKit HMAC Authorization signature)
router.post('/webhook', controller.webhook.bind(controller));

// Authenticated endpoints
router.use(authenticate);

router.get('/status', controller.status.bind(controller));
router.post('/lectures/:id/token', authorize('ADMIN', 'TEACHER', 'STUDENT'), controller.createToken.bind(controller));
router.post(
  '/lectures/:id/participants/:identity/permission',
  authorize('ADMIN', 'TEACHER'),
  controller.setParticipantPermission.bind(controller)
);

export default router;
