import { Router } from 'express';
import { SubjectController } from './subjects.controller';
import { authenticate, authorize } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { createSubjectSchema, updateSubjectSchema, subjectQuerySchema } from './subjects.validator';

const router = Router();
const controller = new SubjectController();

router.get('/', authenticate, validate(subjectQuerySchema, 'query'), controller.list.bind(controller));
router.get('/:id', authenticate, controller.getById.bind(controller));
router.post('/', authenticate, authorize('ADMIN'), validate(createSubjectSchema), controller.create.bind(controller));
router.put('/:id', authenticate, authorize('ADMIN'), validate(updateSubjectSchema), controller.update.bind(controller));
router.delete('/:id', authenticate, authorize('ADMIN'), controller.delete.bind(controller));
router.patch('/:id/restore', authenticate, authorize('ADMIN'), controller.restore.bind(controller));

export default router;
