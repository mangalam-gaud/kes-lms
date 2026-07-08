import { Request, Response, NextFunction } from 'express';
import { DepartmentService } from './departments.service';
import { successResponse } from '../../dto/response.dto';
import { CreateDepartmentInput, UpdateDepartmentInput } from './departments.validator';

const departmentService = new DepartmentService();

export class DepartmentController {
  async findAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await departmentService.findAll(req.query as any);
      res.json(successResponse(result.data, 'Departments fetched successfully', result.meta));
    } catch (error) {
      next(error);
    }
  }

  async findById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const department = await departmentService.findById(req.params.id);
      res.json(successResponse(department));
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = req.body as CreateDepartmentInput;
      const department = await departmentService.create(
        data,
        req.user?.id,
        req.ip || req.socket.remoteAddress
      );
      res.status(201).json(successResponse(department, 'Department created successfully'));
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = req.body as UpdateDepartmentInput;
      const department = await departmentService.update(
        req.params.id,
        data,
        req.user?.id,
        req.ip || req.socket.remoteAddress
      );
      res.json(successResponse(department, 'Department updated successfully'));
    } catch (error) {
      next(error);
    }
  }

  async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await departmentService.delete(
        req.params.id,
        req.user?.id,
        req.ip || req.socket.remoteAddress
      );
      res.json(successResponse(null, 'Department deleted successfully'));
    } catch (error) {
      next(error);
    }
  }

  async restore(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const department = await departmentService.restore(
        req.params.id,
        req.user?.id,
        req.ip || req.socket.remoteAddress
      );
      res.json(successResponse(department, 'Department restored successfully'));
    } catch (error) {
      next(error);
    }
  }
}
