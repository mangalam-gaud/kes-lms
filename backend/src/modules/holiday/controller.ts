import { Request, Response, NextFunction } from 'express';
import { HolidayService } from './service';
import { successResponse } from '../../dto/response.dto';
import { HTTP_STATUS } from '../../constants/statusCodes';

const holidayService = new HolidayService();

export class HolidayController {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await holidayService.list(req.query as any);
      res.json(successResponse(result.data, 'Holidays fetched', result.meta));
    } catch (e) { next(e); }
  }

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      res.json(successResponse(await holidayService.getById(req.params.id)));
    } catch (e) { next(e); }
  }

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const holiday = await holidayService.create(req.body, req.user!.id, req.ip);
      res.status(HTTP_STATUS.CREATED).json(successResponse(holiday, 'Holiday created'));
    } catch (e) { next(e); }
  }

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      res.json(successResponse(await holidayService.update(req.params.id, req.body, req.user!.id, req.ip), 'Holiday updated'));
    } catch (e) { next(e); }
  }

  async delete(req: Request, res: Response, next: NextFunction) {
    try {
      await holidayService.delete(req.params.id, req.user!.id, req.ip);
      res.json(successResponse(null, 'Holiday deleted'));
    } catch (e) { next(e); }
  }

  async getUpcoming(_req: Request, res: Response, next: NextFunction) {
    try {
      res.json(successResponse(await holidayService.getUpcoming()));
    } catch (e) { next(e); }
  }
}
