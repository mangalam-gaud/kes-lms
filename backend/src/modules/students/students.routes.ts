import { Router } from 'express';
import { StudentController } from './students.controller';
import { authenticate, authorize } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import {
  createStudentSchema,
  updateStudentSchema,
  studentQuerySchema,
} from './students.validator';
import multer from 'multer';

const router = Router();
const controller = new StudentController();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

router.get('/', authenticate, authorize('ADMIN', 'TEACHER'), validate(studentQuerySchema, 'query'), controller.list.bind(controller));
router.get('/export', authenticate, authorize('ADMIN', 'TEACHER'), controller.exportStudents.bind(controller));
router.get('/:id', authenticate, authorize('ADMIN', 'TEACHER'), controller.getById.bind(controller));
router.post('/', authenticate, authorize('ADMIN', 'TEACHER'), validate(createStudentSchema), controller.create.bind(controller));
router.put('/:id', authenticate, authorize('ADMIN', 'TEACHER'), validate(updateStudentSchema), controller.update.bind(controller));
router.delete('/:id', authenticate, authorize('ADMIN'), controller.delete.bind(controller));
router.patch('/:id/restore', authenticate, authorize('ADMIN'), controller.restore.bind(controller));
router.post('/import', authenticate, authorize('ADMIN', 'TEACHER'), upload.single('file'), controller.importStudents.bind(controller));

export default router;
