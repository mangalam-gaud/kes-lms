import { Router } from 'express';
import { ClassroomController } from './controller';
import { authenticate, requirePermission } from '../../middleware/auth';
import { PERMISSIONS } from '../../config/rbac';

const router = Router();
const controller = new ClassroomController();

router.use(authenticate);

router.get('/status', controller.status.bind(controller));
router.get(
  '/rooms',
  requirePermission(PERMISSIONS.CLASSROOM_MANAGE),
  controller.listRooms.bind(controller)
);
router.post(
  '/diagnostics/token',
  requirePermission(PERMISSIONS.CLASSROOM_DIAGNOSTICS),
  controller.createDiagnosticToken.bind(controller)
);
router.post(
  '/diagnostics/cleanup',
  requirePermission(PERMISSIONS.CLASSROOM_DIAGNOSTICS),
  controller.cleanupDiagnosticRoom.bind(controller)
);
router.post(
  '/lectures/:id/token',
  requirePermission(PERMISSIONS.CLASSROOM_JOIN),
  controller.createToken.bind(controller)
);
router.get(
  '/lectures/:id/participants',
  requirePermission(PERMISSIONS.CLASSROOM_MANAGE),
  controller.listParticipants.bind(controller)
);
router.post(
  '/lectures/:id/mute-all',
  requirePermission(PERMISSIONS.CLASSROOM_MANAGE),
  controller.muteAllStudents.bind(controller)
);
router.post(
  '/lectures/:id/participants/:identity/permission',
  requirePermission(PERMISSIONS.CLASSROOM_MANAGE),
  controller.setParticipantPermission.bind(controller)
);
router.post(
  '/lectures/:id/participants/:identity/kick',
  requirePermission(PERMISSIONS.CLASSROOM_MANAGE),
  controller.kickParticipant.bind(controller)
);

export default router;
