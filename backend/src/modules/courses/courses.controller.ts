import { Request, Response, NextFunction } from 'express';
import { CourseService } from './courses.service';
import { successResponse } from '../../dto/response.dto';
import { HTTP_STATUS } from '../../constants/statusCodes';

const courseService = new CourseService();

export class CourseController {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { page, limit, search, departmentId, status, sortBy, sortOrder } = req.query as any;
      const result = await courseService.list({ page, limit, search, departmentId, status, sortBy, sortOrder });
      res.json(successResponse(result.data, 'Courses fetched successfully', result.meta));
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const course = await courseService.getById(req.params.id);
      res.json(successResponse(course));
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const course = await courseService.create(req.body, req.user!.id);
      res.status(HTTP_STATUS.CREATED).json(successResponse(course, 'Course created successfully'));
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const course = await courseService.update(req.params.id, req.body, req.user!.id);
      res.json(successResponse(course, 'Course updated successfully'));
    } catch (error) {
      next(error);
    }
  }

  async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await courseService.delete(req.params.id, req.user!.id);
      res.json(successResponse(null, 'Course deleted successfully'));
    } catch (error) {
      next(error);
    }
  }

  async restore(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const course = await courseService.restore(req.params.id, req.user!.id);
      res.json(successResponse(course, 'Course restored successfully'));
    } catch (error) {
      next(error);
    }
  }
}
