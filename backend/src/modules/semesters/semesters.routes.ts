import { Router } from 'express';
import { SemesterController } from './semesters.controller';
import { authenticate, authorize } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import {
  createSemesterSchema,
  updateSemesterSchema,
  semesterQuerySchema,
} from './semesters.validator';

const router = Router();
const controller = new SemesterController();

router.get('/', authenticate, validate(semesterQuerySchema, 'query'), controller.list.bind(controller));
router.post('/', authenticate, authorize('ADMIN'), validate(createSemesterSchema), controller.create.bind(controller));
router.put('/:id', authenticate, authorize('ADMIN'), validate(updateSemesterSchema), controller.update.bind(controller));
router.patch('/:id/activate', authenticate, authorize('ADMIN'), controller.activate.bind(controller));

export default router;
