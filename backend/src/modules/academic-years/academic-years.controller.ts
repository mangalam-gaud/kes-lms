import { Request, Response, NextFunction } from 'express';
import { AcademicYearService } from './academic-years.service';
import { successResponse } from '../../dto/response.dto';
import { HTTP_STATUS } from '../../constants/statusCodes';
import { CreateAcademicYearInput, UpdateAcademicYearInput, AcademicYearQueryInput } from './academic-years.validator';

const academicYearService = new AcademicYearService();

export class AcademicYearController {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = req.query as unknown as AcademicYearQueryInput;
      const result = await academicYearService.findAll(query);
      res.json(successResponse(result.data, 'Academic years retrieved', result.meta));
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = req.body as CreateAcademicYearInput;
      const year = await academicYearService.create(data, req.user?.id);
      res.status(HTTP_STATUS.CREATED).json(successResponse(year, 'Academic year created'));
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const data = req.body as UpdateAcademicYearInput;
      const year = await academicYearService.update(id, data, req.user?.id);
      res.json(successResponse(year, 'Academic year updated'));
    } catch (error) {
      next(error);
    }
  }

  async activate(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const year = await academicYearService.activate(id, req.user?.id);
      res.json(successResponse(year, 'Academic year activated'));
    } catch (error) {
      next(error);
    }
  }
}
