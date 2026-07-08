import { Router } from 'express';
import { TimetableController } from './controller';
import { authenticate, authorize } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { createTimetableSchema, updateTimetableSchema, timetableQuerySchema, rescheduleSchema, cancelSchema } from './validators';

const router = Router();
const controller = new TimetableController();

router.get('/', authenticate, validate(timetableQuerySchema, 'query'), controller.list.bind(controller));
router.get('/teacher', authenticate, authorize('TEACHER'), controller.getTeacherTimetable.bind(controller));
router.get('/student', authenticate, authorize('STUDENT'), controller.getStudentTimetable.bind(controller));
router.get('/batch/:batchId', authenticate, controller.getByBatchAndDay.bind(controller));
router.get('/:id', authenticate, controller.getById.bind(controller));
router.post('/', authenticate, authorize('ADMIN'), validate(createTimetableSchema), controller.create.bind(controller));
router.put('/:id', authenticate, authorize('ADMIN'), validate(updateTimetableSchema), controller.update.bind(controller));
router.delete('/:id', authenticate, authorize('ADMIN'), controller.delete.bind(controller));
router.post('/:id/reschedule', authenticate, authorize('ADMIN'), validate(rescheduleSchema), controller.reschedule.bind(controller));
router.post('/:id/cancel', authenticate, authorize('ADMIN'), validate(cancelSchema), controller.cancel.bind(controller));

export default router;
