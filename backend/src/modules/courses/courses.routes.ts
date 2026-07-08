import { Router } from 'express';
import { CourseController } from './courses.controller';
import { authenticate, authorize } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { createCourseSchema, updateCourseSchema, courseQuerySchema } from './courses.validator';

const router = Router();
const controller = new CourseController();

router.get('/', authenticate, validate(courseQuerySchema, 'query'), controller.list.bind(controller));
router.get('/:id', authenticate, controller.getById.bind(controller));
router.post('/', authenticate, authorize('ADMIN'), validate(createCourseSchema), controller.create.bind(controller));
router.put('/:id', authenticate, authorize('ADMIN'), validate(updateCourseSchema), controller.update.bind(controller));
router.delete('/:id', authenticate, authorize('ADMIN'), controller.delete.bind(controller));
router.patch('/:id/restore', authenticate, authorize('ADMIN'), controller.restore.bind(controller));

export default router;
