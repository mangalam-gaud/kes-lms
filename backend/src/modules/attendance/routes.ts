import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { AttendanceController } from './controller';
import {
  attendanceQuerySchema, heartbeatSchema, joinClassSchema, leaveClassSchema,
  bulkAttendanceSchema,
} from './validators';

const router = Router();
const ctrl = new AttendanceController();

router.use(authenticate);

router.get('/', authorize('ADMIN', 'TEACHER'), validate(attendanceQuerySchema, 'query'), ctrl.list.bind(ctrl));
router.get('/analytics', authorize('ADMIN', 'TEACHER'), ctrl.analytics.bind(ctrl));
router.get('/reports', authorize('ADMIN', 'TEACHER'), validate(attendanceQuerySchema, 'query'), ctrl.reports.bind(ctrl));
router.get('/export', authorize('ADMIN', 'TEACHER'), validate(attendanceQuerySchema, 'query'), ctrl.exportData.bind(ctrl));
router.get('/monthly-trends', authorize('ADMIN', 'TEACHER'), ctrl.monthlyTrends.bind(ctrl));
router.get('/student/:studentId', authorize('ADMIN', 'TEACHER'), ctrl.getByStudent.bind(ctrl));
router.get('/lecture/:lectureId', authorize('ADMIN', 'TEACHER'), ctrl.getByLecture.bind(ctrl));
router.get('/:id', authorize('ADMIN', 'TEACHER'), ctrl.getById.bind(ctrl));

router.post('/join', authorize('STUDENT'), validate(joinClassSchema), ctrl.joinClass.bind(ctrl));
router.post('/leave', authorize('STUDENT'), validate(leaveClassSchema), ctrl.leaveClass.bind(ctrl));
router.post('/heartbeat', authorize('STUDENT'), validate(heartbeatSchema), ctrl.heartbeat.bind(ctrl));
router.post('/bulk', authorize('ADMIN', 'TEACHER'), validate(bulkAttendanceSchema), ctrl.bulkUpdate.bind(ctrl));

router.get('/my/attendance', authorize('STUDENT'), ctrl.getMyAttendance.bind(ctrl));
router.get('/my/analytics', authorize('STUDENT'), ctrl.myAnalytics.bind(ctrl));
router.get('/my/recovery-opportunities', authorize('STUDENT'), ctrl.recoveryOpportunities.bind(ctrl));

export default router;
