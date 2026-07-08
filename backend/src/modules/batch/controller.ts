import { Request, Response, NextFunction } from 'express';
import { BatchService } from './service';
import { successResponse } from '../../dto/response.dto';
import { HTTP_STATUS } from '../../constants/statusCodes';

const batchService = new BatchService();

export class BatchController {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await batchService.list(req.query as any, req.user?.role);
      res.json(successResponse(result.data, 'Batches fetched', result.meta));
    } catch (e) { next(e); }
  }

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      res.json(successResponse(await batchService.getById(req.params.id)));
    } catch (e) { next(e); }
  }

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const batch = await batchService.create(req.body, req.user!.id, req.ip);
      res.status(HTTP_STATUS.CREATED).json(successResponse(batch, 'Batch created'));
    } catch (e) { next(e); }
  }

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      res.json(successResponse(await batchService.update(req.params.id, req.body, req.user!.id, req.ip), 'Batch updated'));
    } catch (e) { next(e); }
  }

  async delete(req: Request, res: Response, next: NextFunction) {
    try {
      await batchService.delete(req.params.id, req.user!.id, req.ip);
      res.json(successResponse(null, 'Batch deleted'));
    } catch (e) { next(e); }
  }

  async restore(req: Request, res: Response, next: NextFunction) {
    try {
      res.json(successResponse(await batchService.restore(req.params.id, req.user!.id, req.ip), 'Batch restored'));
    } catch (e) { next(e); }
  }

  async assignStudents(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await batchService.assignStudents(req.params.id, req.body.studentIds, req.user!.id, req.ip);
      res.json(successResponse(result, 'Students assigned'));
    } catch (e) { next(e); }
  }

  async removeStudent(req: Request, res: Response, next: NextFunction) {
    try {
      await batchService.removeStudent(req.params.id, req.params.studentId, req.user!.id, req.ip);
      res.json(successResponse(null, 'Student removed from batch'));
    } catch (e) { next(e); }
  }

  async assignTeachers(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await batchService.assignTeachers(req.params.id, req.body.teacherIds, req.user!.id, req.ip);
      res.json(successResponse(result, 'Teachers assigned'));
    } catch (e) { next(e); }
  }

  async removeTeacher(req: Request, res: Response, next: NextFunction) {
    try {
      await batchService.removeTeacher(req.params.id, req.params.teacherId, req.user!.id, req.ip);
      res.json(successResponse(null, 'Teacher removed from batch'));
    } catch (e) { next(e); }
  }

  async assignSubjects(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await batchService.assignSubjects(req.params.id, req.body.subjectIds, req.user!.id, req.ip);
      res.json(successResponse(result, 'Subjects assigned'));
    } catch (e) { next(e); }
  }

  async removeSubject(req: Request, res: Response, next: NextFunction) {
    try {
      await batchService.removeSubject(req.params.id, req.params.subjectId, req.user!.id, req.ip);
      res.json(successResponse(null, 'Subject removed from batch'));
    } catch (e) { next(e); }
  }

  async getAnalytics(req: Request, res: Response, next: NextFunction) {
    try {
      res.json(successResponse(await batchService.getAnalytics(req.params.id)));
    } catch (e) { next(e); }
  }

  async exportBatches(req: Request, res: Response, next: NextFunction) {
    try {
      const format = (req.query.format as string) || 'csv';
      const result = await batchService.exportBatches(req.query as any, format, req.user?.role);
      res.setHeader('Content-Type', result.contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
      res.send(result.data);
    } catch (e) { next(e); }
  }
}
