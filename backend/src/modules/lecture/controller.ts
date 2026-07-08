import { Request, Response, NextFunction } from 'express';
import { LectureService } from './service';
import { successResponse } from '../../dto/response.dto';
import { HTTP_STATUS } from '../../constants/statusCodes';

const lectureService = new LectureService();

function getIp(req: Request): string {
  return (req.ip || req.socket?.remoteAddress || '0.0.0.0') as string;
}

export class LectureController {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await lectureService.list(req.query);
      res.json(successResponse(result.data, 'Lectures fetched', result.meta));
    } catch (e) { next(e); }
  }

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      res.json(successResponse(await lectureService.getById(req.params.id)));
    } catch (e) { next(e); }
  }

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const lecture = await lectureService.create(req.body, req.user!.id, getIp(req));
      res.status(HTTP_STATUS.CREATED).json(successResponse(lecture, 'Lecture created'));
    } catch (e) { next(e); }
  }

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      res.json(successResponse(await lectureService.update(req.params.id, req.body, req.user!.id, getIp(req)), 'Lecture updated'));
    } catch (e) { next(e); }
  }

  async delete(req: Request, res: Response, next: NextFunction) {
    try {
      await lectureService.delete(req.params.id, req.user!.id, getIp(req));
      res.json(successResponse(null, 'Lecture cancelled'));
    } catch (e) { next(e); }
  }

  async startClass(req: Request, res: Response, next: NextFunction) {
    try {
      res.json(successResponse(await lectureService.startClass(req.params.id, req.user!.id, getIp(req)), 'Class started'));
    } catch (e) { next(e); }
  }

  async endClass(req: Request, res: Response, next: NextFunction) {
    try {
      res.json(successResponse(await lectureService.endClass(req.params.id, req.user!.id, getIp(req)), 'Class ended'));
    } catch (e) { next(e); }
  }

  async reschedule(req: Request, res: Response, next: NextFunction) {
    try {
      res.json(successResponse(await lectureService.reschedule(req.params.id, req.body, req.user!.id, getIp(req)), 'Lecture rescheduled'));
    } catch (e) { next(e); }
  }

  async cancel(req: Request, res: Response, next: NextFunction) {
    try {
      res.json(successResponse(await lectureService.cancel(req.params.id, req.body, req.user!.id, getIp(req)), 'Lecture cancelled'));
    } catch (e) { next(e); }
  }

  async calendar(req: Request, res: Response, next: NextFunction) {
    try {
      res.json(successResponse(await lectureService.getCalendar(req.query)));
    } catch (e) { next(e); }
  }

  async addResource(req: Request, res: Response, next: NextFunction) {
    try {
      const data: any = { ...req.body };
      if (req.file) {
        data.fileName = req.file.filename;
        data.filePath = `resources/${req.file.filename}`;
        data.fileType = req.file.mimetype;
        data.fileSize = req.file.size;
      }
      const resource = await lectureService.addResource(req.params.id, data, req.user!.id, getIp(req));
      res.status(HTTP_STATUS.CREATED).json(successResponse(resource, 'Resource added'));
    } catch (e) { next(e); }
  }

  async removeResource(req: Request, res: Response, next: NextFunction) {
    try {
      await lectureService.removeResource(req.params.id, req.params.resourceId, req.user!.id, getIp(req));
      res.json(successResponse(null, 'Resource removed'));
    } catch (e) { next(e); }
  }

  async analytics(_req: Request, res: Response, next: NextFunction) {
    try {
      res.json(successResponse(await lectureService.getAnalytics()));
    } catch (e) { next(e); }
  }

  async exportCSV(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await lectureService.export(req.query, 'csv');
      res.json(successResponse(result.data, 'Export data', result.meta));
    } catch (e) { next(e); }
  }

  async myLectures(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await lectureService.list({ ...req.query, teacherId: (req.user as any)?.teacherId });
      res.json(successResponse(result.data, 'My lectures fetched', result.meta));
    } catch (e) { next(e); }
  }
}
