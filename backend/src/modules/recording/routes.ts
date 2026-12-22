import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { RecordingController } from './controller';
import { recordingQuerySchema, updateRecordingSchema, updateProgressSchema, watchEventSchema } from './validators';

const router = Router();
const ctrl = new RecordingController();

router.use(authenticate);

router.get('/', authorize('ADMIN'), validate(recordingQuerySchema, 'query'), ctrl.list.bind(ctrl));
router.get('/analytics', authorize('ADMIN', 'TEACHER'), ctrl.analytics.bind(ctrl));
router.get('/lecture/:lectureId', ctrl.getByLectureId.bind(ctrl));
router.get('/:id', ctrl.getById.bind(ctrl));
router.get('/:id/play', ctrl.play.bind(ctrl));
router.get('/:id/progress', authorize('ADMIN', 'TEACHER'), ctrl.getProgress.bind(ctrl));
router.get('/:id/watch-events', authorize('ADMIN'), ctrl.getWatchEvents.bind(ctrl));

router.put('/:id/status', authorize('ADMIN'), validate(updateRecordingSchema), ctrl.updateStatus.bind(ctrl));
router.put('/:id/progress', authorize('STUDENT'), validate(updateProgressSchema), ctrl.updateProgress.bind(ctrl));

router.post('/:id/watch-events', authorize('STUDENT'), validate(watchEventSchema), ctrl.logWatchEvent.bind(ctrl));

router.get('/admin/attendance-recoveries', authorize('ADMIN'), ctrl.getAttendanceRecoveries.bind(ctrl));

router.delete('/:id', authorize('ADMIN'), ctrl.delete.bind(ctrl));

export default router;
