import { Request, Response, NextFunction } from 'express';
import { InstituteService } from './institute.service';
import { successResponse } from '../../dto/response.dto';
import { UpdateInstituteInput } from './institute.validator';

const instituteService = new InstituteService();

export class InstituteController {
  async get(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const institute = await instituteService.get();
      res.json(successResponse(institute));
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = req.body as UpdateInstituteInput;
      const institute = await instituteService.update(
        data,
        req.user?.id,
        req.ip || req.socket.remoteAddress
      );
      res.json(successResponse(institute, 'Institute updated successfully'));
    } catch (error) {
      next(error);
    }
  }
}
