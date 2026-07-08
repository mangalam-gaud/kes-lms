import { z } from 'zod';

const genderEnum = z.enum(['MALE', 'FEMALE', 'OTHER']);

export const createTeacherSchema = z.object({
  teacherId: z.string().min(1, 'Teacher ID is required'),
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.string().email('Invalid email'),
  phone: z.string().max(20, 'Phone max 20 characters').regex(/^\d+$/, 'Phone must be digits only').optional().nullable(),
  gender: genderEnum.optional().nullable(),
  dateOfBirth: z.string().optional().nullable(),
  qualification: z.string().max(200, 'Qualification max 200 characters').optional().nullable(),
  designation: z.string().max(100, 'Designation max 100 characters').optional().nullable(),
  experience: z.number().int().min(0).max(60, 'Experience max 60 years').optional().nullable(),
  departmentId: z.string().uuid().optional().nullable(),
});

export const updateTeacherSchema = z.object({
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional(),
  email: z.string().email().optional(),
  phone: z.string().max(20).regex(/^\d+$/, 'Phone must be digits only').optional().nullable(),
  gender: genderEnum.optional().nullable(),
  dateOfBirth: z.string().optional().nullable(),
  qualification: z.string().max(200).optional().nullable(),
  designation: z.string().max(100).optional().nullable(),
  experience: z.number().int().min(0).max(60).optional().nullable(),
  departmentId: z.string().uuid().optional().nullable(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED', 'ON_LEAVE']).optional(),
});

export const updateAvailabilitySchema = z.object({
  availability: z.enum(['AVAILABLE', 'BUSY', 'ON_LEAVE', 'UNAVAILABLE']),
});

export const teacherQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().optional(),
  search: z.string().optional(),
  departmentId: z.string().uuid().optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED', 'ON_LEAVE']).optional(),
  availability: z.enum(['AVAILABLE', 'BUSY', 'ON_LEAVE', 'UNAVAILABLE']).optional(),
  qualification: z.string().optional(),
  designation: z.string().optional(),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
  includeDeleted: z.coerce.boolean().optional(),
});

export const assignSubjectSchema = z.object({
  subjectId: z.string().uuid('Invalid subject ID'),
});

export const assignBatchSchema = z.object({
  batchId: z.string().uuid('Invalid batch ID'),
});

export type CreateTeacherInput = z.infer<typeof createTeacherSchema>;
export type UpdateTeacherInput = z.infer<typeof updateTeacherSchema>;
export type TeacherQueryInput = z.infer<typeof teacherQuerySchema>;
export type AssignSubjectInput = z.infer<typeof assignSubjectSchema>;
export type AssignBatchInput = z.infer<typeof assignBatchSchema>;
