import { Router } from 'express';
import { LectureController } from './controller';
import { authenticate, authorize } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { resourceUpload } from '../../middleware/upload';
import {
  createLectureSchema, updateLectureSchema, rescheduleLectureSchema,
  cancelLectureSchema, lectureQuerySchema, calendarQuerySchema, createResourceSchema,
} from './validators';

const router = Router();
const ctrl = new LectureController();

router.get('/', authenticate, validate(lectureQuerySchema, 'query'), ctrl.list.bind(ctrl));
router.get('/calendar', authenticate, validate(calendarQuerySchema, 'query'), ctrl.calendar.bind(ctrl));
router.get('/analytics', authenticate, authorize('ADMIN'), ctrl.analytics.bind(ctrl));
router.get('/export', authenticate, authorize('ADMIN', 'TEACHER'), validate(lectureQuerySchema, 'query'), ctrl.exportCSV.bind(ctrl));
router.get('/my-lectures', authenticate, authorize('ADMIN', 'TEACHER'), ctrl.myLectures.bind(ctrl));
router.get('/:id', authenticate, ctrl.getById.bind(ctrl));
router.post('/', authenticate, authorize('ADMIN', 'TEACHER'), validate(createLectureSchema), ctrl.create.bind(ctrl));
router.put('/:id', authenticate, authorize('ADMIN', 'TEACHER'), validate(updateLectureSchema), ctrl.update.bind(ctrl));
router.delete('/:id', authenticate, authorize('ADMIN'), ctrl.delete.bind(ctrl));
router.post('/:id/start', authenticate, authorize('ADMIN', 'TEACHER'), ctrl.startClass.bind(ctrl));
router.post('/:id/end', authenticate, authorize('ADMIN', 'TEACHER'), ctrl.endClass.bind(ctrl));
router.post('/:id/reschedule', authenticate, authorize('ADMIN', 'TEACHER'), validate(rescheduleLectureSchema), ctrl.reschedule.bind(ctrl));
router.post('/:id/cancel', authenticate, authorize('ADMIN', 'TEACHER'), validate(cancelLectureSchema), ctrl.cancel.bind(ctrl));
router.post('/:id/resources', authenticate, authorize('ADMIN', 'TEACHER'), resourceUpload.single('file'), validate(createResourceSchema), ctrl.addResource.bind(ctrl));
router.delete('/:id/resources/:resourceId', authenticate, authorize('ADMIN', 'TEACHER'), ctrl.removeResource.bind(ctrl));

export default router;
