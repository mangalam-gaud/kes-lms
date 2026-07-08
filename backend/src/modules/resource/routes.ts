import { Router } from 'express';
import { ResourceController } from './controller';
import { authenticate, authorize } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { resourceUpload } from '../../middleware/upload';
import {
  createResourceSchema, updateResourceSchema, resourceQuerySchema,
} from './validators';

const router = Router();
const ctrl = new ResourceController();

router.get('/', authenticate, validate(resourceQuerySchema, 'query'), ctrl.list.bind(ctrl));
router.get('/:id', authenticate, ctrl.getById.bind(ctrl));
router.get('/:id/download', authenticate, ctrl.download.bind(ctrl));
router.post('/', authenticate, authorize('ADMIN', 'TEACHER'), resourceUpload.single('file'), validate(createResourceSchema), ctrl.create.bind(ctrl));
router.put('/:id', authenticate, authorize('ADMIN', 'TEACHER'), validate(updateResourceSchema), ctrl.update.bind(ctrl));
router.delete('/:id', authenticate, authorize('ADMIN'), ctrl.delete.bind(ctrl));
router.post('/:id/restore', authenticate, authorize('ADMIN'), ctrl.restore.bind(ctrl));

export default router;
