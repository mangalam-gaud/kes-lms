import { z } from 'zod';
import { AcademicStatus } from '@prisma/client';

export const createSemesterSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  number: z.number().int().min(1, 'Semester number must be at least 1'),
  startDate: z.string().refine((val) => !isNaN(Date.parse(val)), 'Invalid start date'),
  endDate: z.string().refine((val) => !isNaN(Date.parse(val)), 'Invalid end date'),
  academicYearId: z.string().uuid('Invalid academic year ID').optional(),
}).refine((data) => new Date(data.startDate) < new Date(data.endDate), {
  message: 'Start date must be before end date',
  path: ['endDate'],
});

export const updateSemesterSchema = z.object({
  name: z.string().min(1).optional(),
  number: z.number().int().min(1).optional(),
  startDate: z.string().refine((val) => !isNaN(Date.parse(val)), 'Invalid date').optional(),
  endDate: z.string().refine((val) => !isNaN(Date.parse(val)), 'Invalid date').optional(),
  academicYearId: z.string().uuid().optional().nullable(),
  status: z.nativeEnum(AcademicStatus).optional(),
}).refine((data) => {
  if (data.startDate && data.endDate) {
    return new Date(data.startDate) < new Date(data.endDate);
  }
  return true;
}, {
  message: 'Start date must be before end date',
  path: ['endDate'],
});

export const semesterQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(10),
  search: z.string().optional(),
  status: z.nativeEnum(AcademicStatus).optional(),
  academicYearId: z.string().uuid().optional(),
  sortBy: z.enum(['name', 'number', 'startDate', 'endDate', 'status', 'createdAt', 'updatedAt']).optional().default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
});

export type CreateSemesterInput = z.infer<typeof createSemesterSchema>;
export type UpdateSemesterInput = z.infer<typeof updateSemesterSchema>;
export type SemesterQueryInput = z.infer<typeof semesterQuerySchema>;
