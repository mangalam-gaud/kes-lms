import { Router } from 'express';
import { BatchController } from './controller';
import { authenticate, authorize } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import {
  createBatchSchema, updateBatchSchema, batchQuerySchema,
  assignStudentSchema, assignTeacherSchema, assignSubjectSchema,
} from './validators';

const router = Router();
const controller = new BatchController();

router.get('/', authenticate, validate(batchQuerySchema, 'query'), controller.list.bind(controller));
router.get('/export', authenticate, authorize('ADMIN', 'TEACHER'), controller.exportBatches.bind(controller));
router.get('/:id', authenticate, controller.getById.bind(controller));
router.get('/:id/analytics', authenticate, controller.getAnalytics.bind(controller));
router.post('/', authenticate, authorize('ADMIN'), validate(createBatchSchema), controller.create.bind(controller));
router.put('/:id', authenticate, authorize('ADMIN'), validate(updateBatchSchema), controller.update.bind(controller));
router.delete('/:id', authenticate, authorize('ADMIN'), controller.delete.bind(controller));
router.patch('/:id/restore', authenticate, authorize('ADMIN'), controller.restore.bind(controller));
router.post('/:id/students', authenticate, authorize('ADMIN'), validate(assignStudentSchema), controller.assignStudents.bind(controller));
router.delete('/:id/students/:studentId', authenticate, authorize('ADMIN'), controller.removeStudent.bind(controller));
router.post('/:id/teachers', authenticate, authorize('ADMIN'), validate(assignTeacherSchema), controller.assignTeachers.bind(controller));
router.delete('/:id/teachers/:teacherId', authenticate, authorize('ADMIN'), controller.removeTeacher.bind(controller));
router.post('/:id/subjects', authenticate, authorize('ADMIN'), validate(assignSubjectSchema), controller.assignSubjects.bind(controller));
router.delete('/:id/subjects/:subjectId', authenticate, authorize('ADMIN'), controller.removeSubject.bind(controller));

export default router;
