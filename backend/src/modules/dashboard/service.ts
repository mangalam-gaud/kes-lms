import { DashboardRepository } from './repository';
import { NotFoundError } from '../../utils/errors';
import { logger } from '../../utils/logger';

const repo = new DashboardRepository();

const CACHE_TTL_MS = 60_000;
const MAX_CACHE_ENTRIES = 200;

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const dashboardCache = new Map<string, CacheEntry<unknown>>();
const inFlightRequests = new Map<string, Promise<unknown>>();

function isTransientDbError(err: unknown): boolean {
  const message = err instanceof Error ? `${err.message} ${(err as any).code || ''}` : String(err);
  return /Closed|P1017|P1001|P1002|P2024|ECONNRESET|ETIMEDOUT|EPIPE|Connection terminated|socket hang up/i.test(
    message,
  );
}

async function withTransientDbRetry<T>(
  operation: () => Promise<T>,
  label: string,
  maxAttempts = 3,
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (err) {
      lastError = err;
      if (!isTransientDbError(err) || attempt === maxAttempts) {
        throw err;
      }
      const delayMs = attempt * 350;
      logger.warn(
        { label, attempt, delayMs, err: err instanceof Error ? err.message : String(err) },
        'Transient database error loading dashboard, retrying',
      );
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

function pruneCache() {
  if (dashboardCache.size <= MAX_CACHE_ENTRIES) return;
  const now = Date.now();
  for (const [key, entry] of dashboardCache.entries()) {
    if (entry.expiresAt <= now) dashboardCache.delete(key);
  }
  if (dashboardCache.size > MAX_CACHE_ENTRIES) {
    const oldestKey = dashboardCache.keys().next().value;
    if (oldestKey) dashboardCache.delete(oldestKey);
  }
}

async function getCachedDashboard<T>(
  cacheKey: string,
  loader: () => Promise<T>,
  forceRefresh = false,
): Promise<T> {
  const now = Date.now();
  if (!forceRefresh) {
    const cached = dashboardCache.get(cacheKey);
    if (cached && cached.expiresAt > now) {
      return cached.value as T;
    }
  }

  const flightKey = forceRefresh ? `${cacheKey}:refresh` : cacheKey;
  const existingFlight = inFlightRequests.get(flightKey);
  if (existingFlight) {
    return existingFlight as Promise<T>;
  }

  const promise = withTransientDbRetry(loader, cacheKey)
    .then((data) => {
      pruneCache();
      dashboardCache.set(cacheKey, { value: data, expiresAt: Date.now() + CACHE_TTL_MS });
      return data;
    })
    .finally(() => {
      inFlightRequests.delete(flightKey);
    });

  inFlightRequests.set(flightKey, promise);
  return promise;
}

export class DashboardService {
  async getAdminDashboard(forceRefresh = false) {
    return getCachedDashboard('admin', () => repo.getAdminDashboardData(), forceRefresh);
  }

  async getTeacherDashboard(userId: string, forceRefresh = false) {
    return getCachedDashboard(
      `teacher:${userId}`,
      () => repo.getTeacherDashboardData(userId),
      forceRefresh,
    );
  }

  async getStudentDashboard(userId: string, forceRefresh = false) {
    return getCachedDashboard(
      `student:${userId}`,
      () => repo.getStudentDashboardData(userId),
      forceRefresh,
    );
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
