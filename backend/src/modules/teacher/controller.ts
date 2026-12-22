import { Request, Response, NextFunction } from 'express';
import { TeacherService } from './service';
import { successResponse } from '../../dto/response.dto';
import { HTTP_STATUS } from '../../constants/statusCodes';
import { AppError } from '../../middleware/errorHandler';

const teacherService = new TeacherService();

export class TeacherController {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = req.query as any;
      const result = await teacherService.list(query, req.user?.role);
      res.json(successResponse(result.data, 'Teachers fetched successfully', result.meta));
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const teacher = await teacherService.getById(req.params.id);
      res.json(successResponse(teacher));
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const teacher = await teacherService.create(req.body, req.user!.id, req.ip);
      res.status(HTTP_STATUS.CREATED).json(successResponse(teacher, 'Teacher created successfully'));
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const teacher = await teacherService.update(req.params.id, req.body, req.user!.id, req.ip);
      res.json(successResponse(teacher, 'Teacher updated successfully'));
    } catch (error) {
      next(error);
    }
  }

  async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await teacherService.delete(req.params.id, req.user!.id, req.ip);
      res.json(successResponse(null, 'Teacher deleted successfully'));
    } catch (error) {
      next(error);
    }
  }

  async restore(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const teacher = await teacherService.restore(req.params.id, req.user!.id, req.ip);
      res.json(successResponse(teacher, 'Teacher restored successfully'));
    } catch (error) {
      next(error);
    }
  }

  async assignSubject(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const assignment = await teacherService.assignSubject(req.params.id, req.body, req.user!.id, req.ip);
      res.status(HTTP_STATUS.CREATED).json(successResponse(assignment, 'Subject assigned successfully'));
    } catch (error) {
      next(error);
    }
  }

  async removeSubject(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await teacherService.removeSubject(req.params.id, req.params.subjectId, req.user!.id, req.ip);
      res.json(successResponse(null, 'Subject removed successfully'));
    } catch (error) {
      next(error);
    }
  }

  async assignBatch(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const assignment = await teacherService.assignBatch(req.params.id, req.body, req.user!.id, req.ip);
      res.status(HTTP_STATUS.CREATED).json(successResponse(assignment, 'Batch assigned successfully'));
    } catch (error) {
      next(error);
    }
  }

  async removeBatch(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await teacherService.removeBatch(req.params.id, req.params.batchId, req.user!.id, req.ip);
      res.json(successResponse(null, 'Batch removed successfully'));
    } catch (error) {
      next(error);
    }
  }

  async updateAvailability(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (req.user!.role === 'TEACHER') {
        const teacher = await teacherService.getById(req.params.id);
        if (teacher.userId !== req.user!.id) {
          throw new AppError(HTTP_STATUS.FORBIDDEN, 'You can only update your own availability');
        }
      }
      const result = await teacherService.updateAvailability(req.params.id, req.body.availability, req.user!.id, req.ip);
      res.json(successResponse(result, 'Availability updated successfully'));
    } catch (error) {
      next(error);
    }
  }

  async getProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const profile = await teacherService.getProfile(req.user!.id);
      res.json(successResponse(profile));
    } catch (error) {
      next(error);
    }
  }

  async updateProfilePhoto(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.file) throw new AppError(HTTP_STATUS.BAD_REQUEST, 'Profile photo is required');
      const teacher = await teacherService.getProfile(req.user!.id);
      const updated = await teacherService.update(teacher.id, { profilePhoto: (req.file as any).path } as any, req.user!.id, req.ip);
      res.json(successResponse(updated, 'Profile photo updated successfully'));
    } catch (error) {
      next(error);
    }
  }

  async getWorkload(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (req.user!.role === 'TEACHER') {
        const teacher = await teacherService.getById(req.params.id);
        if (teacher.userId !== req.user!.id) {
          throw new AppError(HTTP_STATUS.FORBIDDEN, 'You can only view your own workload');
        }
      }
      const workload = await teacherService.getWorkload(req.params.id);
      res.json(successResponse(workload));
    } catch (error) {
      next(error);
    }
  }

  async exportTeachers(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const format = (req.query.format as string) || 'csv';
      const query = req.query as any;
      const result = await teacherService.exportTeachers(query, format, req.user?.role);
      res.setHeader('Content-Type', result.contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
      res.send(result.data);
    } catch (error) {
      next(error);
    }
  }
}
