import { Request, Response, NextFunction } from 'express';
import { StudentService } from './students.service';
import { successResponse } from '../../dto/response.dto';
import { HTTP_STATUS } from '../../constants/statusCodes';
import { AppError } from '../../middleware/errorHandler';

const studentService = new StudentService();

export class StudentController {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = req.query as any;
      const result = await studentService.list(query, req.user?.role);
      res.json(successResponse(result.data, 'Students fetched successfully', result.meta));
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const student = await studentService.getById(req.params.id);
      res.json(successResponse(student));
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const student = await studentService.create(req.body, req.user!.id, req.ip);
      res.status(HTTP_STATUS.CREATED).json(successResponse(student, 'Student created successfully'));
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const student = await studentService.update(req.params.id, req.body, req.user!.id, req.ip);
      res.json(successResponse(student, 'Student updated successfully'));
    } catch (error) {
      next(error);
    }
  }

  async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await studentService.delete(req.params.id, req.user!.id, req.ip);
      res.json(successResponse(null, 'Student deleted successfully'));
    } catch (error) {
      next(error);
    }
  }

  async restore(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const student = await studentService.restore(req.params.id, req.user!.id, req.ip);
      res.json(successResponse(student, 'Student restored successfully'));
    } catch (error) {
      next(error);
    }
  }

  async importStudents(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.file) {
        throw new AppError(HTTP_STATUS.BAD_REQUEST, 'File is required');
      }
      const preview = req.query.preview === 'true';
      const result = await studentService.importStudents(
        req.file,
        preview,
        req.user!.id,
        req.ip
      );
      res.json(
        successResponse(result, preview ? 'Import preview generated' : 'Students imported successfully')
      );
    } catch (error) {
      next(error);
    }
  }

  async exportStudents(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const format = (req.query.format as string) || 'csv';
      const query = req.query as any;
      const result = await studentService.exportStudents(query, format, req.user?.role);
      res.setHeader('Content-Type', result.contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
      res.send(result.data);
    } catch (error) {
      next(error);
    }
  }
}
