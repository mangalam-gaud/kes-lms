import { z } from 'zod';

const genderEnum = z.enum(['MALE', 'FEMALE', 'OTHER']);

export const createStudentSchema = z.object({
  studentId: z.string().min(1, 'Student ID is required'),
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.string().email('Invalid email'),
  phone: z.string().regex(/^\d{10}$/, 'Phone must be 10 digits').optional().nullable(),
  gender: genderEnum.optional().nullable(),
  dateOfBirth: z.string().optional().nullable(),
  departmentId: z.string().uuid().optional().nullable(),
  courseId: z.string().uuid().optional().nullable(),
  currentSemesterId: z.string().uuid().optional().nullable(),
  batchId: z.string().uuid().optional().nullable(),
  rollNumber: z.string().optional().nullable(),
}).refine(
  (data) => {
    if (data.batchId && !data.rollNumber) return false;
    return true;
  },
  { message: 'Roll number is required when batch is selected', path: ['rollNumber'] }
);

export const updateStudentSchema = z.object({
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional(),
  email: z.string().email().optional(),
  phone: z.string().regex(/^\d{10}$/, 'Phone must be 10 digits').optional().nullable(),
  gender: genderEnum.optional().nullable(),
  dateOfBirth: z.string().optional().nullable(),
  departmentId: z.string().uuid().optional().nullable(),
  courseId: z.string().uuid().optional().nullable(),
  currentSemesterId: z.string().uuid().optional().nullable(),
});

export const studentQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().optional(),
  search: z.string().optional(),
  departmentId: z.string().uuid().optional(),
  courseId: z.string().uuid().optional(),
  semesterId: z.string().uuid().optional(),
  batchId: z.string().uuid().optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED', 'GRADUATED']).optional(),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
  includeDeleted: z.coerce.boolean().optional(),
});

export type CreateStudentInput = z.infer<typeof createStudentSchema>;
export type UpdateStudentInput = z.infer<typeof updateStudentSchema>;
export type StudentQueryInput = z.infer<typeof studentQuerySchema>;
