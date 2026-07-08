import { Router } from 'express';
import { AssignmentController } from './controller';
import { authenticate, authorize } from '../../middleware/auth';
import { getUploadMiddleware } from '../../middleware/upload';

const router = Router();
const controller = new AssignmentController();
const assignmentUpload = getUploadMiddleware('assignments', undefined, 10 * 1024 * 1024);

// Admin routes
router.get('/admin/analytics', authenticate, authorize('ADMIN'), controller.getAnalytics.bind(controller));
router.get('/admin/export', authenticate, authorize('ADMIN'), controller.export.bind(controller));

// Teacher routes
router.get('/teacher/analytics', authenticate, authorize('TEACHER'), controller.getTeacherAnalytics.bind(controller));
router.get('/teacher/assignments', authenticate, authorize('TEACHER'), controller.listAssignments.bind(controller));
router.post('/teacher/assignments', authenticate, authorize('TEACHER'), controller.createAssignment.bind(controller));
router.put('/teacher/assignments/:id', authenticate, authorize('TEACHER'), controller.updateAssignment.bind(controller));
router.post('/teacher/assignments/:id/publish', authenticate, authorize('TEACHER'), controller.publishAssignment.bind(controller));
router.delete('/teacher/assignments/:id', authenticate, authorize('TEACHER'), controller.deleteAssignment.bind(controller));
router.get('/teacher/assignments/:id', authenticate, authorize('TEACHER'), controller.getAssignment.bind(controller));
router.get('/teacher/submissions', authenticate, authorize('TEACHER'), controller.listSubmissions.bind(controller));
router.get('/teacher/submissions/:id', authenticate, authorize('TEACHER'), controller.getSubmission.bind(controller));
router.get('/teacher/assignments/:assignmentId/submissions', authenticate, authorize('TEACHER'), controller.getSubmissionsForAssignment.bind(controller));
router.put('/teacher/submissions/:id/review', authenticate, authorize('TEACHER'), controller.reviewSubmission.bind(controller));
router.get('/teacher/submissions/:id/download', authenticate, authorize('TEACHER'), controller.downloadSubmissionFile.bind(controller));

// Student routes
router.get('/student/analytics', authenticate, authorize('STUDENT'), controller.getStudentAnalytics.bind(controller));
router.get('/student/assignments', authenticate, authorize('STUDENT'), controller.listAssignments.bind(controller));
router.get('/student/assignments/:id', authenticate, authorize('STUDENT'), controller.getAssignment.bind(controller));
router.post('/student/assignments/:assignmentId/submit', authenticate, authorize('STUDENT'), controller.submitAssignment.bind(controller));
router.get('/student/submissions', authenticate, authorize('STUDENT'), controller.getMySubmissions.bind(controller));
router.get('/student/submissions/:id', authenticate, authorize('STUDENT'), controller.getSubmission.bind(controller));

// File upload for student submissions
router.post('/student/assignments/:assignmentId/upload', authenticate, authorize('STUDENT'), assignmentUpload.single('file'), controller.uploadSubmission.bind(controller));

export default router;
