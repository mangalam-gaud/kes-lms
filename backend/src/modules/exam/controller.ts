import { Request, Response, NextFunction } from 'express';
import { ExamService } from './service';
import {
  createQuestionSchema,
  updateQuestionSchema,
  questionQuerySchema,
  createExamSchema,
  updateExamSchema,
  examQuerySchema,
  saveAnswerSchema,
  saveAnswersSchema,
  antiCheatSchema,
  examReportQuerySchema,
} from './validators';
import { ForbiddenError } from '../../utils/errors';

const service = new ExamService();

export class ExamController {
  // ─── Questions ──────────────────────────────────────────────
  async listQuestions(req: Request, res: Response, next: NextFunction) {
    try {
      const query = questionQuerySchema.parse(req.query);
      const result = await service.listQuestions(query);
      res.json({ success: true, data: result.data, meta: result.meta });
    } catch (err) { next(err); }
  }

  async getQuestion(req: Request, res: Response, next: NextFunction) {
    try {
      const question = await service.getQuestion(req.params.id);
      res.json({ success: true, data: question });
    } catch (err) { next(err); }
  }

  async createQuestion(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createQuestionSchema.parse(req.body);
      const user = (req as any).user;
      if (user.role !== 'ADMIN' && user.id !== data.teacherId) {
        throw new ForbiddenError('Not authorized');
      }
      const question = await service.createQuestion(data);
      res.status(201).json({ success: true, data: question });
    } catch (err) { next(err); }
  }

  async updateQuestion(req: Request, res: Response, next: NextFunction) {
    try {
      const data = updateQuestionSchema.parse(req.body);
      const question = await service.updateQuestion(req.params.id, data);
      res.json({ success: true, data: question });
    } catch (err) { next(err); }
  }

  async deleteQuestion(req: Request, res: Response, next: NextFunction) {
    try {
      await service.deleteQuestion(req.params.id);
      res.json({ success: true, message: 'Question deleted' });
    } catch (err) { next(err); }
  }

  // ─── Exams ──────────────────────────────────────────────────
  async listExams(req: Request, res: Response, next: NextFunction) {
    try {
      const query = examQuerySchema.parse(req.query);
      const result = await service.listExams(query);
      res.json({ success: true, data: result.data, meta: result.meta });
    } catch (err) { next(err); }
  }

  async getExam(req: Request, res: Response, next: NextFunction) {
    try {
      const exam = await service.getExam(req.params.id, (req as any).user);
      res.json({ success: true, data: exam });
    } catch (err) { next(err); }
  }

  async createExam(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createExamSchema.parse(req.body);
      const user = (req as any).user;
      if (user.role !== 'ADMIN' && user.id !== data.teacherId) {
        throw new ForbiddenError('Not authorized');
      }
      const exam = await service.createExam(data);
      res.status(201).json({ success: true, data: exam });
    } catch (err) { next(err); }
  }

  async updateExam(req: Request, res: Response, next: NextFunction) {
    try {
      const data = updateExamSchema.parse(req.body);
      const exam = await service.updateExam(req.params.id, data);
      res.json({ success: true, data: exam });
    } catch (err) { next(err); }
  }

  async deleteExam(req: Request, res: Response, next: NextFunction) {
    try {
      await service.deleteExam(req.params.id);
      res.json({ success: true, message: 'Exam deleted' });
    } catch (err) { next(err); }
  }

  async publishExam(req: Request, res: Response, next: NextFunction) {
    try {
      const exam = await service.publishExam(req.params.id);
      res.json({ success: true, data: exam });
    } catch (err) { next(err); }
  }

  async publishResults(req: Request, res: Response, next: NextFunction) {
    try {
      const exam = await service.publishResults(req.params.id);
      res.json({ success: true, data: exam });
    } catch (err) { next(err); }
  }

  async evaluateAttempt(req: Request, res: Response, next: NextFunction) {
    try {
      const attempt = await service.evaluateAnswers(req.params.id);
      res.json({ success: true, data: attempt });
    } catch (err) { next(err); }
  }

  async updateAnswerGrade(req: Request, res: Response, next: NextFunction) {
    try {
      const { attemptId, answerId } = req.params;
      const { marksObtained, feedback } = req.body;
      const answer = await service.updateAnswerGrade(attemptId, answerId, marksObtained, feedback);
      res.json({ success: true, data: answer });
    } catch (err) { next(err); }
  }

  async addQuestionToExam(req: Request, res: Response, next: NextFunction) {
    try {
      const { examId, questionId } = req.params;
      const { marks, order } = req.body;
      const result = await service.addQuestionToExam(examId, questionId, marks, order);
      res.status(201).json({ success: true, data: result });
    } catch (err) { next(err); }
  }

  async removeQuestionFromExam(req: Request, res: Response, next: NextFunction) {
    try {
      const { examId, questionId } = req.params;
      const result = await service.removeQuestionFromExam(examId, questionId);
      res.json({ success: true, data: result });
    } catch (err) { next(err); }
  }

  // ─── Student Actions ────────────────────────────────────────
  async startExam(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const ipAddress = req.ip || req.socket.remoteAddress;
      const userAgent = req.headers['user-agent'];
      const attempt = await service.startExam(user.id, req.params.id, ipAddress, userAgent);
      res.status(201).json({ success: true, data: attempt });
    } catch (err) { next(err); }
  }

  async saveAnswer(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const data = saveAnswerSchema.parse(req.body);
      const answer = await service.saveAnswer(user.id, req.params.id, data);
      res.json({ success: true, data: answer });
    } catch (err) { next(err); }
  }

  async saveAnswers(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const { answers } = saveAnswersSchema.parse(req.body);
      const results = await service.saveAnswers(user.id, req.params.id, answers);
      res.json({ success: true, data: results });
    } catch (err) { next(err); }
  }

  async submitExam(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const attempt = await service.submitExam(user.id, req.params.id);
      res.json({ success: true, data: attempt });
    } catch (err) { next(err); }
  }

  async getMyAttempts(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const result = await service.getStudentAttempts(user.id);
      res.json({ success: true, data: result.data, total: result.total });
    } catch (err) { next(err); }
  }

  async getAttempt(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const attempt = await service.getAttemptById(req.params.id);
      if (user.role === 'STUDENT' && attempt.studentId !== user.id) {
        throw new ForbiddenError('Not your attempt');
      }
      res.json({ success: true, data: attempt });
    } catch (err) { next(err); }
  }

  async getExamHistory(req: Request, res: Response, next: NextFunction) {
    try {
      const attempts = await service.getAttemptsForExam(req.params.id);
      res.json({ success: true, data: attempts.data, meta: attempts.meta });
    } catch (err) { next(err); }
  }

  async getAttempts(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.getAttemptsForExam(req.params.id);
      res.json({ success: true, data: result.data, meta: result.meta });
    } catch (err) { next(err); }
  }

  // ─── Anti-Cheat ─────────────────────────────────────────────
  async logAntiCheatEvent(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const data = antiCheatSchema.parse(req.body);
      const attempt = await service.logAntiCheatEvent(user.id, req.params.id, data.eventType, data.details);
      res.json({ success: true, data: attempt });
    } catch (err) { next(err); }
  }

  // ─── Reports & Analytics ────────────────────────────────────
  async getReports(req: Request, res: Response, next: NextFunction) {
    try {
      const query = examReportQuerySchema.parse(req.query);
      if (query.examId) {
        const report = await service.getExamReport(query.examId);
        res.json({ success: true, data: report });
      } else {
        res.json({ success: true, data: [] });
      }
    } catch (err) { next(err); }
  }

  async getAnalytics(_req: Request, res: Response, next: NextFunction) {
    try {
      const analytics = await service.getAnalytics();
      res.json({ success: true, data: analytics });
    } catch (err) { next(err); }
  }

  async getTeacherAnalytics(req: Request, res: Response, next: NextFunction) {
    try {
      const teacherId = (req as any).user.id;
      const analytics = await service.getTeacherAnalytics(teacherId);
      res.json({ success: true, data: analytics });
    } catch (err) { next(err); }
  }

  async exportExams(req: Request, res: Response, next: NextFunction) {
    try {
      const query = examQuerySchema.parse(req.query);
      const data = await service.exportExams(query);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }
}
