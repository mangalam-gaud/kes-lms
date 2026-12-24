import { Request, Response, NextFunction } from 'express';
import { RecordingService } from './service';

const service = new RecordingService();

export class RecordingController {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.list(req.query);
      res.json({ success: true, ...result });
    } catch (err) { next(err); }
  }

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const recording = await service.getById(req.params.id, req.user);
      res.json({ success: true, data: recording });
    } catch (err) { next(err); }
  }

  async getByLectureId(req: Request, res: Response, next: NextFunction) {
    try {
      const recording = await service.getByLectureId(req.params.lectureId, req.user);
      res.json({ success: true, data: recording });
    } catch (err) { next(err); }
  }

  async play(req: Request, res: Response, next: NextFunction) {
    try {
      const { url, recording } = await service.getPlayUrl(req.params.id, req.user!.id, req.user!.role);
      res.json({ success: true, data: { url, recording } });
    } catch (err) { next(err); }
  }

  async updateStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const recording = await service.updateStatus(req.params.id, req.body.status);
      res.json({ success: true, data: recording });
    } catch (err) { next(err); }
  }

  async delete(req: Request, res: Response, next: NextFunction) {
    try {
      await service.delete(req.params.id);
      res.json({ success: true, message: 'Recording deleted' });
    } catch (err) { next(err); }
  }

  async analytics(_req: Request, res: Response, next: NextFunction) {
    try {
      const data = await service.getAnalytics();
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }

  async updateProgress(req: Request, res: Response, next: NextFunction) {
    try {
      const progress = await service.updateProgress(req.user!.id, req.params.id, req.body);
      res.json({ success: true, data: progress });
    } catch (err) { next(err); }
  }

  async getProgress(req: Request, res: Response, next: NextFunction) {
    try {
      const progress = await service.getProgress(req.params.id);
      res.json({ success: true, data: progress });
    } catch (err) { next(err); }
  }

  async logWatchEvent(req: Request, res: Response, next: NextFunction) {
    try {
      const event = await service.logWatchEvent(req.user!.id, req.params.id, req.body.eventType, req.body.metadata);
      res.status(201).json({ success: true, data: event });
    } catch (err) { next(err); }
  }

  async getWatchEvents(req: Request, res: Response, next: NextFunction) {
    try {
      const events = await service.getWatchEvents(req.params.id, req.query.studentId as string);
      res.json({ success: true, data: events });
    } catch (err) { next(err); }
  }

  async getAttendanceRecoveries(req: Request, res: Response, next: NextFunction) {
    try {
      const recoveries = await service.getAttendanceRecoveries(req.query.lectureId as string);
      res.json({ success: true, data: recoveries });
    } catch (err) { next(err); }
  }
}
