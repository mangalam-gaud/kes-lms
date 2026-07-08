import { DashboardRepository } from './repository';
import { NotFoundError } from '../../utils/errors';

const repo = new DashboardRepository();

export class DashboardService {
  async getAdminDashboard() {
    const [kpis, widgets] = await Promise.all([
      repo.getAdminKPIs(),
      repo.getAdminWidgets(),
    ]);
    return { kpis, widgets };
  }

  async getTeacherDashboard(userId: string) {
    const [kpis, widgets] = await Promise.all([
      repo.getTeacherKPIs(userId),
      repo.getTeacherWidgets(userId),
    ]);
    return { kpis, widgets };
  }

  async getStudentDashboard(userId: string) {
    const [kpis, widgets] = await Promise.all([
      repo.getStudentKPIs(userId),
      repo.getStudentWidgets(userId),
    ]);
    return { kpis, widgets };
  }

  async getAttendanceAnalytics(filters: any) {
    return repo.getAttendanceAnalytics(filters);
  }

  async getAssignmentAnalytics(filters: any) {
    return repo.getAssignmentAnalytics(filters);
  }

  async getExamAnalytics(filters: any) {
    return repo.getExamAnalytics(filters);
  }

  async getLectureAnalytics(filters: any) {
    return repo.getLectureAnalytics(filters);
  }

  async getCommunicationAnalytics() {
    return repo.getCommunicationAnalytics();
  }

  async getSystemAnalytics() {
    return repo.getSystemAnalytics();
  }

  async getAIUsage(_userId?: string) {
    const total = await repo.getAdminKPIs();
    return { totalConversations: total.aiUsageCount, totalMessages: 0, averageResponseTime: 0 };
  }

  // ─── Reports ──────────────────────────────────────────────────

  async listReports(query: any) {
    return repo.findAllReports(query);
  }

  async getReport(id: string) {
    const report = await repo.findReportById(id);
    if (!report) throw new NotFoundError('Report not found');
    return report;
  }

  async generateReport(data: any, userId?: string) {
    return repo.createReport({
      ...data,
      userId,
      status: 'COMPLETED',
    });
  }

  async deleteReport(id: string) {
    const report = await repo.findReportById(id);
    if (!report) throw new NotFoundError('Report not found');
    await repo.deleteReport(id);
  }

  // ─── Scheduled Reports ────────────────────────────────────────

  async listScheduledReports(userId?: string) {
    return repo.findScheduledReports(userId);
  }

  async createScheduledReport(data: any, userId?: string) {
    const nextRun = this.calculateNextRun(data.frequency);
    return repo.createScheduledReport({ ...data, userId, nextRunAt: nextRun });
  }

  async deleteScheduledReport(id: string) {
    await repo.deleteScheduledReport(id);
  }

  private calculateNextRun(frequency: string): Date {
    const now = new Date();
    switch (frequency) {
      case 'DAILY': return new Date(now.setDate(now.getDate() + 1));
      case 'WEEKLY': return new Date(now.setDate(now.getDate() + 7));
      case 'MONTHLY': return new Date(now.setMonth(now.getMonth() + 1));
      default: return new Date(now.setDate(now.getDate() + 1));
    }
  }
}
