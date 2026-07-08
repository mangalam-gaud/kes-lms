import { z } from 'zod';

export const reportQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().optional(),
  type: z.string().optional(),
  status: z.string().optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
});

export const createReportSchema = z.object({
  name: z.string().min(2).max(200),
  type: z.string().min(1),
  format: z.enum(['CSV', 'EXCEL', 'PDF']).optional().default('CSV'),
  filters: z.record(z.any()).optional(),
});

export const scheduleReportSchema = z.object({
  name: z.string().min(2).max(200),
  type: z.string().min(1),
  format: z.enum(['CSV', 'EXCEL', 'PDF']).optional().default('CSV'),
  frequency: z.enum(['DAILY', 'WEEKLY', 'MONTHLY']),
  filters: z.record(z.any()).optional(),
});

export const analyticsQuerySchema = z.object({
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  departmentId: z.string().optional(),
  courseId: z.string().optional(),
  batchId: z.string().optional(),
  teacherId: z.string().optional(),
  subjectId: z.string().optional(),
});
