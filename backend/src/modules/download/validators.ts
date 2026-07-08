import { z } from 'zod';

export const downloadQuerySchema = z.object({
  userId: z.string().uuid().optional(),
  fileType: z.string().optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().optional(),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
});
