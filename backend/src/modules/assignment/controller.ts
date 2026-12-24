import { Request, Response, NextFunction } from 'express';
import { AssignmentService } from './service';
import { createAssignmentSchema, updateAssignmentSchema, assignmentQuerySchema, submitAssignmentSchema, reviewSubmissionSchema, submissionQuerySchema } from './validators';
import { ForbiddenError, NotFoundError } from '../../utils/errors';
import path from 'path';
import fs from 'fs';

const service = new AssignmentService();

export class AssignmentController {
  async listAssignments(req: Request, res: Response, next: NextFunction) {
    try {
      const query = assignmentQuerySchema.parse(req.query);
      const result = await service.listAssignments(query);
      res.json({ success: true, data: result.data, meta: result.meta });
    } catch (err) { next(err); }
  }

  async getAssignment(req: Request, res: Response, next: NextFunction) {
    try {
      const assignment = await service.getAssignment(req.params.id);
      res.json({ success: true, data: assignment });
    } catch (err) { next(err); }
  }

  async createAssignment(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createAssignmentSchema.parse(req.body);
      const user = (req as any).user;
      if (user.role !== 'ADMIN' && user.id !== data.teacherId) {
        throw new ForbiddenError('Not authorized');
      }
      const assignment = await service.createAssignment(data);
      res.status(201).json({ success: true, data: assignment });
    } catch (err) { next(err); }
  }

  async updateAssignment(req: Request, res: Response, next: NextFunction) {
    try {
      const data = updateAssignmentSchema.parse(req.body);
      const assignment = await service.updateAssignment(req.params.id, data, (req as any).user);
      res.json({ success: true, data: assignment });
    } catch (err) { next(err); }
  }

  async publishAssignment(req: Request, res: Response, next: NextFunction) {
    try {
      const assignment = await service.publishAssignment(req.params.id, (req as any).user);
      res.json({ success: true, data: assignment });
    } catch (err) { next(err); }
  }

  async deleteAssignment(req: Request, res: Response, next: NextFunction) {
    try {
      await service.deleteAssignment(req.params.id, (req as any).user);
      res.json({ success: true, message: 'Assignment deleted' });
    } catch (err) { next(err); }
  }

  async listSubmissions(req: Request, res: Response, next: NextFunction) {
    try {
      const query = submissionQuerySchema.parse(req.query);
      const result = await service.listSubmissions(query);
      res.json({ success: true, data: result.data, meta: result.meta });
    } catch (err) { next(err); }
  }

  async getSubmission(req: Request, res: Response, next: NextFunction) {
    try {
      const submission = await service.getSubmission(req.params.id, (req as any).user);
      res.json({ success: true, data: submission });
    } catch (err) { next(err); }
  }

  async submitAssignment(req: Request, res: Response, next: NextFunction) {
    try {
      const data = submitAssignmentSchema.parse(req.body);
      const user = (req as any).user;
      if (user.role !== 'STUDENT') throw new ForbiddenError('Only students can submit');
      const submission = await service.submitAssignment(user.id, req.params.assignmentId, data);
      res.status(201).json({ success: true, data: submission });
    } catch (err) { next(err); }
  }

  async uploadSubmission(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      if (user.role !== 'STUDENT') throw new ForbiddenError('Only students can submit');
      const file = req.file;
      if (!file) throw new Error('No file provided');
      const data = {
        fileName: file.originalname,
        filePath: file.path.replace(/\\/g, '/'),
        content: req.body.content || null,
      };
      const submission = await service.submitAssignment(user.id, req.params.assignmentId, data);
      res.status(201).json({ success: true, data: submission });
    } catch (err) { next(err); }
  }

  async reviewSubmission(req: Request, res: Response, next: NextFunction) {
    try {
      const data = reviewSubmissionSchema.parse(req.body);
      const submission = await service.reviewSubmission(req.params.id, data, (req as any).user);
      res.json({ success: true, data: submission });
    } catch (err) { next(err); }
  }

  async downloadSubmissionFile(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      if (user.role !== 'TEACHER' && user.role !== 'ADMIN') throw new ForbiddenError('Not authorized');
      const submission = await service.getSubmissionFile(req.params.id, user);
      const filePath = path.resolve(submission.filePath!);
      if (!fs.existsSync(filePath)) throw new NotFoundError('File not found on disk');
      res.download(filePath, submission.fileName || 'submission');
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

  async getStudentAnalytics(req: Request, res: Response, next: NextFunction) {
    try {
      const studentId = (req as any).user.id;
      const analytics = await service.getStudentAnalytics(studentId);
      res.json({ success: true, data: analytics });
    } catch (err) { next(err); }
  }

  async getMySubmissions(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.getMySubmissions((req as any).user.id);
      res.json({ success: true, data: result.data, meta: result.meta });
    } catch (err) { next(err); }
  }

  async getSubmissionsForAssignment(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.getSubmissionsForAssignment(req.params.assignmentId, (req as any).user);
      res.json({ success: true, data: result.data, meta: result.meta });
    } catch (err) { next(err); }
  }

  async export(req: Request, res: Response, next: NextFunction) {
    try {
      const query = assignmentQuerySchema.parse(req.query);
      const data = await service.exportData(query);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }
}
