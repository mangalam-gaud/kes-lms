import { Router } from 'express';
import { AcademicYearController } from './academic-years.controller';
import { authenticate, authorize } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import {
  createAcademicYearSchema,
  updateAcademicYearSchema,
  academicYearQuerySchema,
} from './academic-years.validator';

const router = Router();
const controller = new AcademicYearController();

router.get('/', authenticate, validate(academicYearQuerySchema, 'query'), controller.list.bind(controller));
router.post('/', authenticate, authorize('ADMIN'), validate(createAcademicYearSchema), controller.create.bind(controller));
router.put('/:id', authenticate, authorize('ADMIN'), validate(updateAcademicYearSchema), controller.update.bind(controller));
router.patch('/:id/activate', authenticate, authorize('ADMIN'), controller.activate.bind(controller));

export default router;
