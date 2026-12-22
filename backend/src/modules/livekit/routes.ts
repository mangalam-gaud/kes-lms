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
router.get('/rooms', authorize('ADMIN', 'TEACHER'), controller.listRooms.bind(controller));
router.post('/diagnostics/token', authorize('ADMIN'), controller.createDiagnosticToken.bind(controller));
router.post('/diagnostics/cleanup', authorize('ADMIN'), controller.cleanupDiagnosticRoom.bind(controller));
router.post('/lectures/:id/token', authorize('ADMIN', 'TEACHER', 'STUDENT'), controller.createToken.bind(controller));
router.get(
  '/lectures/:id/participants',
  authorize('ADMIN', 'TEACHER'),
  controller.listParticipants.bind(controller)
);
router.post(
  '/lectures/:id/mute-all',
  authorize('ADMIN', 'TEACHER'),
  controller.muteAllStudents.bind(controller)
);
router.post(
  '/lectures/:id/participants/:identity/permission',
  authorize('ADMIN', 'TEACHER'),
  controller.setParticipantPermission.bind(controller)
);
router.post(
  '/lectures/:id/participants/:identity/kick',
  authorize('ADMIN', 'TEACHER'),
  controller.kickParticipant.bind(controller)
);

export default router;
