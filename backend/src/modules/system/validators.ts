import { z } from 'zod';

export const backupCreateSchema = z.object({
  type: z.enum(['daily', 'weekly', 'monthly', 'manual']).default('manual'),
});

export const restoreSchema = z.object({
  backupId: z.string().min(1),
  components: z.array(z.enum(['database', 'uploads', 'resources', 'recordings', 'config'])).optional(),
});
