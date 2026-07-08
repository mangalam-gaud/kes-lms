import { z } from 'zod';

export const createBatchSchema = z.object({
  name: z.string().min(1, 'Batch name is required'),
  code: z.string().min(1, 'Batch code is required'),
  description: z.string().optional().nullable(),
  courseId: z.string().uuid('Invalid course').optional().nullable(),
  semesterId: z.string().uuid('Invalid semester').optional().nullable(),
  startDate: z.string().optional().nullable(),
  endDate: z.string().optional().nullable(),
  status: z.enum(['UPCOMING', 'ACTIVE', 'COMPLETED', 'ARCHIVED']).optional(),
}).refine(
  (data) => {
    if (data.startDate && data.endDate && new Date(data.startDate) >= new Date(data.endDate)) return false;
    return true;
  },
  { message: 'Start date must be before end date', path: ['endDate'] }
);

export const updateBatchSchema = z.object({
  name: z.string().min(1).optional(),
  code: z.string().min(1).optional(),
  description: z.string().optional().nullable(),
  courseId: z.string().uuid().optional().nullable(),
  semesterId: z.string().uuid().optional().nullable(),
  startDate: z.string().optional().nullable(),
  endDate: z.string().optional().nullable(),
  status: z.enum(['UPCOMING', 'ACTIVE', 'COMPLETED', 'ARCHIVED']).optional(),
});

export const batchQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().optional(),
  search: z.string().optional(),
  courseId: z.string().uuid().optional(),
  semesterId: z.string().uuid().optional(),
  status: z.enum(['UPCOMING', 'ACTIVE', 'COMPLETED', 'ARCHIVED']).optional(),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
  includeDeleted: z.coerce.boolean().optional(),
});

export const assignStudentSchema = z.object({
  studentIds: z.array(z.string().uuid()).min(1, 'At least one student required'),
});

export const assignTeacherSchema = z.object({
  teacherIds: z.array(z.string().uuid()).min(1, 'At least one teacher required'),
});

export const assignSubjectSchema = z.object({
  subjectIds: z.array(z.string().uuid()).min(1, 'At least one subject required'),
});

export type CreateBatchInput = z.infer<typeof createBatchSchema>;
export type UpdateBatchInput = z.infer<typeof updateBatchSchema>;
export type BatchQueryInput = z.infer<typeof batchQuerySchema>;
