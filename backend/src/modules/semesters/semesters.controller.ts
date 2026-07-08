import { Request, Response, NextFunction } from 'express';
import { SemesterService } from './semesters.service';
import { successResponse } from '../../dto/response.dto';
import { HTTP_STATUS } from '../../constants/statusCodes';
import { CreateSemesterInput, UpdateSemesterInput, SemesterQueryInput } from './semesters.validator';

const semesterService = new SemesterService();

export class SemesterController {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = req.query as unknown as SemesterQueryInput;
      const result = await semesterService.findAll(query);
      res.json(successResponse(result.data, 'Semesters retrieved', result.meta));
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = req.body as CreateSemesterInput;
      const semester = await semesterService.create(data, req.user?.id);
      res.status(HTTP_STATUS.CREATED).json(successResponse(semester, 'Semester created'));
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const data = req.body as UpdateSemesterInput;
      const semester = await semesterService.update(id, data, req.user?.id);
      res.json(successResponse(semester, 'Semester updated'));
    } catch (error) {
      next(error);
    }
  }

  async activate(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const semester = await semesterService.activate(id, req.user?.id);
      res.json(successResponse(semester, 'Semester activated'));
    } catch (error) {
      next(error);
    }
  }
}
