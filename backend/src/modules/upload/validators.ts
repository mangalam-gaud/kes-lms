import { z } from 'zod';

export const uploadQuerySchema = z.object({
  category: z.enum(['profile-images', 'assignments', 'resources', 'recordings', 'reports', 'ai-documents']).optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().optional(),
});
