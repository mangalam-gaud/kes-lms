import { Router } from 'express';
import { DepartmentController } from './departments.controller';
import { authenticate, authorize } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import {
  createDepartmentSchema,
  updateDepartmentSchema,
  departmentQuerySchema,
} from './departments.validator';

const router = Router();
const controller = new DepartmentController();

router.get('/', authenticate, validate(departmentQuerySchema, 'query'), controller.findAll.bind(controller));
router.get('/:id', authenticate, controller.findById.bind(controller));
router.post('/', authenticate, authorize('ADMIN'), validate(createDepartmentSchema), controller.create.bind(controller));
router.put('/:id', authenticate, authorize('ADMIN'), validate(updateDepartmentSchema), controller.update.bind(controller));
router.delete('/:id', authenticate, authorize('ADMIN'), controller.delete.bind(controller));
router.patch('/:id/restore', authenticate, authorize('ADMIN'), controller.restore.bind(controller));

export default router;
