import { z } from 'zod';

export const createLearningOutcomeSchema = z.object({
  topicId: z.string().uuid('Valid topic is required'),
  description: z.string().min(1, 'Description is required').max(1000, 'Maximum 1000 characters'),
});

export const updateLearningOutcomeSchema = z.object({
  description: z.string().min(1, 'Description is required').max(1000, 'Maximum 1000 characters'),
});

export const learningOutcomeQuerySchema = z.object({
  page: z.coerce.number().optional(),
  limit: z.coerce.number().optional(),
  search: z.string().optional(),
  topicId: z.string().optional(),
});

export type CreateLearningOutcomeInput = z.infer<typeof createLearningOutcomeSchema>;
export type UpdateLearningOutcomeInput = z.infer<typeof updateLearningOutcomeSchema>;
