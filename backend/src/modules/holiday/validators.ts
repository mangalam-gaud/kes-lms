import { z } from 'zod';

export const createHolidaySchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional().nullable(),
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().min(1, 'End date is required'),
  type: z.enum(['PUBLIC_HOLIDAY', 'INSTITUTE_HOLIDAY', 'EMERGENCY_CLOSURE', 'SPECIAL_EVENT']),
}).refine(
  (data) => new Date(data.startDate) <= new Date(data.endDate),
  { message: 'Start date must be before or equal to end date', path: ['endDate'] }
);

export const updateHolidaySchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().optional().nullable(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  type: z.enum(['PUBLIC_HOLIDAY', 'INSTITUTE_HOLIDAY', 'EMERGENCY_CLOSURE', 'SPECIAL_EVENT']).optional(),
  status: z.enum(['ACTIVE', 'CANCELLED']).optional(),
});

export const holidayQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().optional(),
  search: z.string().optional(),
  type: z.enum(['PUBLIC_HOLIDAY', 'INSTITUTE_HOLIDAY', 'EMERGENCY_CLOSURE', 'SPECIAL_EVENT']).optional(),
  status: z.enum(['ACTIVE', 'CANCELLED']).optional(),
  fromDate: z.string().optional(),
  toDate: z.string().optional(),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
});

export type CreateHolidayInput = z.infer<typeof createHolidaySchema>;
export type UpdateHolidayInput = z.infer<typeof updateHolidaySchema>;
export type HolidayQueryInput = z.infer<typeof holidayQuerySchema>;
