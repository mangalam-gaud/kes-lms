import { z } from 'zod';

export const updateInstituteSchema = z.object({
  name: z.string().min(1, 'Institute name is required').max(200, 'Maximum 200 characters'),
  shortName: z.string().max(50).optional(),
  email: z.string().email('Valid email is required').optional().or(z.literal('')),
  phone: z.string().regex(/^\d*$/, 'Phone must be digits only').optional().or(z.literal('')),
  website: z.string().url('Valid URL is required').optional().or(z.literal('')),
  address: z.string().optional().or(z.literal('')),
  city: z.string().optional().or(z.literal('')),
  state: z.string().optional().or(z.literal('')),
  country: z.string().optional(),
  postalCode: z.string().optional().or(z.literal('')),
  description: z.string().max(1000).optional().or(z.literal('')),
  timezone: z.string().optional(),
  academicYearStartMonth: z.number().int().min(1).max(12).optional(),
});

export type UpdateInstituteInput = z.infer<typeof updateInstituteSchema>;
