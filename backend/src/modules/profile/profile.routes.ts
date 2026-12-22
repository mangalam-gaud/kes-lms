import { Router } from 'express';
import { ProfileController } from './profile.controller';
import { authenticate, requirePermission } from '../../middleware/auth';
import { validateCsrfToken } from '../../middleware/csrf';
import { imageUpload } from '../../middleware/upload';
import { PERMISSIONS } from '../../config/rbac';

const router = Router();
const controller = new ProfileController();

router.get('/', authenticate, requirePermission(PERMISSIONS.PROFILE_READ), controller.getProfile.bind(controller));
router.patch('/', authenticate, requirePermission(PERMISSIONS.PROFILE_UPDATE), validateCsrfToken, controller.updateProfile.bind(controller));
router.post(
  '/photo',
  authenticate,
  requirePermission(PERMISSIONS.PROFILE_UPDATE),
  validateCsrfToken,
  imageUpload.single('photo'),
  controller.uploadPhoto.bind(controller)
);
router.delete(
  '/photo',
  authenticate,
  requirePermission(PERMISSIONS.PROFILE_UPDATE),
  validateCsrfToken,
  controller.deletePhoto.bind(controller)
);
router.get('/permissions', authenticate, controller.getPermissions.bind(controller));

export default router;
