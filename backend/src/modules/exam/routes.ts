import { Router } from 'express';
import { ExamController } from './controller';
import { authenticate, authorize } from '../../middleware/auth';

const router = Router();
const controller = new ExamController();

// ─── Admin routes ─────────────────────────────────────────────
router.get('/admin/analytics', authenticate, authorize('ADMIN'), controller.getAnalytics.bind(controller));
router.get('/admin/reports', authenticate, authorize('ADMIN'), controller.getReports.bind(controller));
router.get('/admin/export', authenticate, authorize('ADMIN'), controller.exportExams.bind(controller));

// ─── Teacher routes (also accessible by admin) ────────────────
router.get('/teacher/analytics', authenticate, authorize('TEACHER', 'ADMIN'), controller.getTeacherAnalytics.bind(controller));
router.get('/teacher/reports', authenticate, authorize('TEACHER', 'ADMIN'), controller.getReports.bind(controller));

router.get('/teacher/questions', authenticate, authorize('TEACHER', 'ADMIN'), controller.listQuestions.bind(controller));
router.post('/teacher/questions', authenticate, authorize('TEACHER', 'ADMIN'), controller.createQuestion.bind(controller));
router.put('/teacher/questions/:id', authenticate, authorize('TEACHER', 'ADMIN'), controller.updateQuestion.bind(controller));
router.delete('/teacher/questions/:id', authenticate, authorize('TEACHER', 'ADMIN'), controller.deleteQuestion.bind(controller));
router.get('/teacher/questions/:id', authenticate, authorize('TEACHER', 'ADMIN'), controller.getQuestion.bind(controller));

router.get('/teacher/exams', authenticate, authorize('TEACHER', 'ADMIN'), controller.listExams.bind(controller));
router.post('/teacher/exams', authenticate, authorize('TEACHER', 'ADMIN'), controller.createExam.bind(controller));
router.put('/teacher/exams/:id', authenticate, authorize('TEACHER', 'ADMIN'), controller.updateExam.bind(controller));
router.delete('/teacher/exams/:id', authenticate, authorize('TEACHER', 'ADMIN'), controller.deleteExam.bind(controller));
router.get('/teacher/exams/:id', authenticate, authorize('TEACHER', 'ADMIN'), controller.getExam.bind(controller));
router.post('/teacher/exams/:id/publish', authenticate, authorize('TEACHER', 'ADMIN'), controller.publishExam.bind(controller));
router.post('/teacher/exams/:id/publish-results', authenticate, authorize('TEACHER', 'ADMIN'), controller.publishResults.bind(controller));
router.post('/teacher/attempts/:id/evaluate', authenticate, authorize('TEACHER', 'ADMIN'), controller.evaluateAttempt.bind(controller));
router.put('/teacher/attempts/:attemptId/answers/:answerId/grade', authenticate, authorize('TEACHER', 'ADMIN'), controller.updateAnswerGrade.bind(controller));
router.post('/teacher/exams/:examId/questions/:questionId', authenticate, authorize('TEACHER', 'ADMIN'), controller.addQuestionToExam.bind(controller));
router.delete('/teacher/exams/:examId/questions/:questionId', authenticate, authorize('TEACHER', 'ADMIN'), controller.removeQuestionFromExam.bind(controller));
router.get('/teacher/exams/:id/attempts', authenticate, authorize('TEACHER', 'ADMIN'), controller.getAttempts.bind(controller));

// ─── Student routes ───────────────────────────────────────────
router.get('/student/exams', authenticate, authorize('STUDENT'), controller.listExams.bind(controller));
router.get('/student/exams/:id', authenticate, authorize('STUDENT'), controller.getExam.bind(controller));
router.post('/student/exams/:id/start', authenticate, authorize('STUDENT'), controller.startExam.bind(controller));
router.put('/student/exams/:id/save', authenticate, authorize('STUDENT'), controller.saveAnswers.bind(controller));
router.post('/student/exams/:id/submit', authenticate, authorize('STUDENT'), controller.submitExam.bind(controller));
router.post('/student/exams/:id/anti-cheat', authenticate, authorize('STUDENT'), controller.logAntiCheatEvent.bind(controller));
router.get('/student/attempts', authenticate, authorize('STUDENT'), controller.getMyAttempts.bind(controller));
router.get('/student/attempts/:id', authenticate, authorize('STUDENT'), controller.getAttempt.bind(controller));

export default router;
