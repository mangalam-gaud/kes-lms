import { z } from 'zod';

export const chatRequestSchema = z.object({
  sessionId: z.string().uuid().optional(),
  message: z.string().min(1).max(10000),
});

export const createSessionSchema = z.object({
  title: z.string().max(200).optional(),
});

export const updateSessionSchema = z.object({
  title: z.string().max(200).optional(),
});

export const sessionQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().optional(),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
});

export const chatHistoryQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().optional(),
  provider: z.string().optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
});
