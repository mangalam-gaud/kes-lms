import { Request, Response, NextFunction } from 'express';
import { AttendanceService } from './service';

const service = new AttendanceService();

export class AttendanceController {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.list(req.query);
      res.json({ success: true, ...result });
    } catch (err) { next(err); }
  }

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const record = await service.getById(req.params.id);
      res.json({ success: true, data: record });
    } catch (err) { next(err); }
  }

  async getByLecture(req: Request, res: Response, next: NextFunction) {
    try {
      const records = await service.getByLecture(req.params.lectureId);
      res.json({ success: true, data: records });
    } catch (err) { next(err); }
  }

  async getByStudent(req: Request, res: Response, next: NextFunction) {
    try {
      const records = await service.getByStudent(req.params.studentId, req.query);
      res.json({ success: true, data: records });
    } catch (err) { next(err); }
  }

  async getMyAttendance(req: Request, res: Response, next: NextFunction) {
    try {
      const records = await service.getByStudent(req.user!.id, req.query);
      res.json({ success: true, data: records });
    } catch (err) { next(err); }
  }

  async joinClass(req: Request, res: Response, next: NextFunction) {
    try {
      const record = await service.joinClass(req.user!.id, req.body.lectureId);
      res.json({ success: true, data: record });
    } catch (err) { next(err); }
  }

  async leaveClass(req: Request, res: Response, next: NextFunction) {
    try {
      const record = await service.leaveClass(req.user!.id, req.body.lectureId, req.body);
      res.json({ success: true, data: record });
    } catch (err) { next(err); }
  }

  async heartbeat(req: Request, res: Response, next: NextFunction) {
    try {
      const record = await service.heartbeat(req.user!.id, req.body.lectureId, req.body);
      res.json({ success: true, data: record });
    } catch (err) { next(err); }
  }

  async bulkUpdate(req: Request, res: Response, next: NextFunction) {
    try {
      const records = await service.bulkUpdate(req.body.lectureId, req.body.records);
      res.json({ success: true, data: records });
    } catch (err) { next(err); }
  }

  async analytics(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await service.getAnalytics(req.query);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }

  async myAnalytics(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await service.getStudentAnalytics(req.user!.id);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }

  async recoveryOpportunities(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await service.getRecoveryOpportunities(req.user!.id);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }

  async monthlyTrends(req: Request, res: Response, next: NextFunction) {
    try {
      const year = parseInt(req.query.year as string) || new Date().getFullYear();
      const month = req.query.month ? parseInt(req.query.month as string) : undefined;
      const data = await service.getMonthlyTrends(year, month);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }

  async reports(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await service.getReports(req.query);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }

  async exportData(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await service.exportData(req.query);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }
}
