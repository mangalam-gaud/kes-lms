import { Router } from 'express';
import { DashboardController } from './controller';
import { authenticate, authorize } from '../../middleware/auth';

const router = Router();
const ctrl = new DashboardController();

router.get('/dashboard/admin', authenticate, authorize('ADMIN'), ctrl.getAdminDashboard.bind(ctrl));
router.get('/dashboard/teacher', authenticate, authorize('TEACHER', 'ADMIN'), ctrl.getTeacherDashboard.bind(ctrl));
router.get('/dashboard/student', authenticate, authorize('STUDENT', 'ADMIN'), ctrl.getStudentDashboard.bind(ctrl));

router.get('/analytics/attendance', authenticate, authorize('ADMIN'), ctrl.getAttendanceAnalytics.bind(ctrl));
router.get('/analytics/assignments', authenticate, authorize('ADMIN'), ctrl.getAssignmentAnalytics.bind(ctrl));
router.get('/analytics/exams', authenticate, authorize('ADMIN'), ctrl.getExamAnalytics.bind(ctrl));
router.get('/analytics/lectures', authenticate, authorize('ADMIN'), ctrl.getLectureAnalytics.bind(ctrl));
router.get('/analytics/communication', authenticate, authorize('ADMIN'), ctrl.getCommunicationAnalytics.bind(ctrl));
router.get('/analytics/system', authenticate, authorize('ADMIN'), ctrl.getSystemAnalytics.bind(ctrl));
router.get('/analytics/ai', authenticate, ctrl.getAIUsage.bind(ctrl));

router.get('/reports/export', authenticate, authorize('ADMIN'), ctrl.getReport.bind(ctrl));

router.get('/reports/schedule', authenticate, ctrl.listScheduledReports.bind(ctrl));
router.post('/reports/schedule', authenticate, authorize('ADMIN'), ctrl.createScheduledReport.bind(ctrl));
router.delete('/reports/schedule/:id', authenticate, authorize('ADMIN'), ctrl.deleteScheduledReport.bind(ctrl));

router.get('/reports', authenticate, authorize('ADMIN'), ctrl.listReports.bind(ctrl));
router.post('/reports', authenticate, authorize('ADMIN'), ctrl.generateReport.bind(ctrl));
router.get('/reports/:id', authenticate, authorize('ADMIN'), ctrl.getReport.bind(ctrl));
router.delete('/reports/:id', authenticate, authorize('ADMIN'), ctrl.deleteReport.bind(ctrl));

export default router;
