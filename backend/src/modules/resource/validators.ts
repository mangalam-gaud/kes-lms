import { z } from 'zod';

export const createResourceSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200, 'Title max 200 characters'),
  subjectId: z.string().uuid('Invalid subject').optional().nullable(),
  description: z.string().max(1000).optional().nullable(),
});

export const updateResourceSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(1000).optional().nullable(),
  subjectId: z.string().uuid().optional().nullable(),
});

export const resourceQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().optional(),
  search: z.string().optional(),
  subjectId: z.string().uuid().optional(),
  teacherId: z.string().uuid().optional(),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
  includeDeleted: z.coerce.boolean().optional(),
});
