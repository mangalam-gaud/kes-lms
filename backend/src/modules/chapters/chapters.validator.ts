import { z } from 'zod';

export const createChapterSchema = z.object({
  subjectId: z.string().uuid('Valid subject is required'),
  name: z.string().min(1, 'Title is required').max(200, 'Maximum 200 characters'),
  description: z.string().max(1000).optional().or(z.literal('')),
  orderNumber: z.number().int().positive('Must be a positive number').optional(),
});

export const updateChapterSchema = createChapterSchema.partial().omit({ subjectId: true });

export const chapterQuerySchema = z.object({
  page: z.coerce.number().optional(),
  limit: z.coerce.number().optional(),
  search: z.string().optional(),
  subjectId: z.string().optional(),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
});

export type CreateChapterInput = z.infer<typeof createChapterSchema>;
export type UpdateChapterInput = z.infer<typeof updateChapterSchema>;
