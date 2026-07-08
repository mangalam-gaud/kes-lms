import { Request, Response, NextFunction } from 'express';
import { SubjectService } from './subjects.service';
import { successResponse } from '../../dto/response.dto';
import { HTTP_STATUS } from '../../constants/statusCodes';

const subjectService = new SubjectService();

export class SubjectController {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { page, limit, search, courseId, semesterId, status, sortBy, sortOrder } = req.query as any;
      const result = await subjectService.list({ page, limit, search, courseId, semesterId, status, sortBy, sortOrder });
      res.json(successResponse(result.data, 'Subjects fetched successfully', result.meta));
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const subject = await subjectService.getById(req.params.id);
      res.json(successResponse(subject));
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const subject = await subjectService.create(req.body, req.user!.id);
      res.status(HTTP_STATUS.CREATED).json(successResponse(subject, 'Subject created successfully'));
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const subject = await subjectService.update(req.params.id, req.body, req.user!.id);
      res.json(successResponse(subject, 'Subject updated successfully'));
    } catch (error) {
      next(error);
    }
  }

  async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await subjectService.delete(req.params.id, req.user!.id);
      res.json(successResponse(null, 'Subject deleted successfully'));
    } catch (error) {
      next(error);
    }
  }

  async restore(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const subject = await subjectService.restore(req.params.id, req.user!.id);
      res.json(successResponse(subject, 'Subject restored successfully'));
    } catch (error) {
      next(error);
    }
  }
}
