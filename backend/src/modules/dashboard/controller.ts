import { Request, Response, NextFunction } from 'express';
import { DashboardService } from './service';
import { reportQuerySchema, createReportSchema, scheduleReportSchema, analyticsQuerySchema } from './validators';

const service = new DashboardService();

export class DashboardController {
  async getAdminDashboard(req: Request, res: Response, next: NextFunction) {
    try {
      const forceRefresh = req.query.refresh === 'true';
      const data = await service.getAdminDashboard(forceRefresh);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }

  async getTeacherDashboard(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const forceRefresh = req.query.refresh === 'true';
      const data = await service.getTeacherDashboard(user.id, forceRefresh);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }

  async getStudentDashboard(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const forceRefresh = req.query.refresh === 'true';
      const data = await service.getStudentDashboard(user.id, forceRefresh);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }

  async getAttendanceAnalytics(req: Request, res: Response, next: NextFunction) {
    try {
      const filters = analyticsQuerySchema.parse(req.query);
      const data = await service.getAttendanceAnalytics(filters);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }

  async getAssignmentAnalytics(req: Request, res: Response, next: NextFunction) {
    try {
      const filters = analyticsQuerySchema.parse(req.query);
      const data = await service.getAssignmentAnalytics(filters);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }

  async getExamAnalytics(req: Request, res: Response, next: NextFunction) {
    try {
      const filters = analyticsQuerySchema.parse(req.query);
      const data = await service.getExamAnalytics(filters);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }

  async getLectureAnalytics(req: Request, res: Response, next: NextFunction) {
    try {
      const filters = analyticsQuerySchema.parse(req.query);
      const data = await service.getLectureAnalytics(filters);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }

  async getCommunicationAnalytics(_req: Request, res: Response, next: NextFunction) {
    try {
      const data = await service.getCommunicationAnalytics();
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }

  async getSystemAnalytics(_req: Request, res: Response, next: NextFunction) {
    try {
      const data = await service.getSystemAnalytics();
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }

  async getAIUsage(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const data = await service.getAIUsage(user.id);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }

  async listReports(req: Request, res: Response, next: NextFunction) {
    try {
      const query = reportQuerySchema.parse(req.query);
      const data = await service.listReports(query);
      res.json({ success: true, data: data.data, meta: data.meta });
    } catch (err) { next(err); }
  }

  async getReport(req: Request, res: Response, next: NextFunction) {
    try {
      const report = await service.getReport(req.params.id);
      res.json({ success: true, data: report });
    } catch (err) { next(err); }
  }

  async generateReport(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const data = createReportSchema.parse(req.body);
      const report = await service.generateReport(data, user.id);
      res.status(201).json({ success: true, data: report });
    } catch (err) { next(err); }
  }

  async deleteReport(req: Request, res: Response, next: NextFunction) {
    try {
      await service.deleteReport(req.params.id);
      res.json({ success: true, message: 'Report deleted' });
    } catch (err) { next(err); }
  }

  async listScheduledReports(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const data = await service.listScheduledReports(user.role === 'ADMIN' ? undefined : user.id);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }

  async createScheduledReport(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const data = scheduleReportSchema.parse(req.body);
      const report = await service.createScheduledReport(data, user.id);
      res.status(201).json({ success: true, data: report });
    } catch (err) { next(err); }
  }

  async deleteScheduledReport(req: Request, res: Response, next: NextFunction) {
    try {
      await service.deleteScheduledReport(req.params.id);
      res.json({ success: true, message: 'Scheduled report deleted' });
    } catch (err) { next(err); }
  }
}
