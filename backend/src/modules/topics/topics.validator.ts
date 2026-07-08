import { z } from 'zod';

export const createTopicSchema = z.object({
  chapterId: z.string().uuid('Valid chapter is required'),
  name: z.string().min(1, 'Title is required').max(200, 'Maximum 200 characters'),
  description: z.string().max(1000).optional().or(z.literal('')),
  orderNumber: z.number().int().positive('Must be a positive number').optional(),
});

export const updateTopicSchema = createTopicSchema.partial().omit({ chapterId: true });

export const topicQuerySchema = z.object({
  page: z.coerce.number().optional(),
  limit: z.coerce.number().optional(),
  search: z.string().optional(),
  chapterId: z.string().optional(),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
});

export type CreateTopicInput = z.infer<typeof createTopicSchema>;
export type UpdateTopicInput = z.infer<typeof updateTopicSchema>;
