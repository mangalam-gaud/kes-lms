import { z } from 'zod';

export const createAssignmentSchema = z.object({
  subjectId: z.string().uuid('Invalid subject'),
  teacherId: z.string().uuid('Invalid teacher'),
  batchId: z.string().uuid('Invalid batch'),
  title: z.string().min(1, 'Title required').max(200, 'Title max 200 chars'),
  description: z.string().max(2000, 'Description max 2000 chars').optional().nullable(),
  instructions: z.string().max(5000, 'Instructions max 5000 chars').optional().nullable(),
  totalMarks: z.number().min(1, 'Minimum marks 1'),
  publishDate: z.string().refine((v) => !isNaN(Date.parse(v)), 'Invalid date').optional().nullable(),
  dueDate: z.string().refine((v) => !isNaN(Date.parse(v)), 'Invalid date'),
  allowLateSubmission: z.boolean().optional(),
  lateSubmissionDays: z.number().int().min(0).optional(),
  latePenaltyPercent: z.number().min(0).max(100).optional().nullable(),
  resubmissionAllowed: z.boolean().optional(),
  status: z.enum(['DRAFT', 'PUBLISHED', 'CLOSED', 'ARCHIVED']).optional(),
}).refine((data) => {
  if (data.publishDate && data.dueDate) {
    return new Date(data.publishDate) < new Date(data.dueDate);
  }
  return true;
}, { message: 'Publish date must be before due date', path: ['publishDate'] });

export const updateAssignmentSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).optional().nullable(),
  instructions: z.string().max(5000).optional().nullable(),
  totalMarks: z.number().min(1).optional(),
  publishDate: z.string().refine((v) => !isNaN(Date.parse(v)), 'Invalid date').optional().nullable(),
  dueDate: z.string().refine((v) => !isNaN(Date.parse(v)), 'Invalid date').optional(),
  allowLateSubmission: z.boolean().optional(),
  lateSubmissionDays: z.number().int().min(0).optional(),
  latePenaltyPercent: z.number().min(0).max(100).optional().nullable(),
  resubmissionAllowed: z.boolean().optional(),
  status: z.enum(['DRAFT', 'PUBLISHED', 'CLOSED', 'ARCHIVED']).optional(),
});

export const assignmentQuerySchema = z.object({
  search: z.string().optional(),
  subjectId: z.string().uuid().optional(),
  teacherId: z.string().uuid().optional(),
  batchId: z.string().uuid().optional(),
  status: z.enum(['DRAFT', 'PUBLISHED', 'CLOSED', 'ARCHIVED']).optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().optional(),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
});

export const submissionQuerySchema = z.object({
  assignmentId: z.string().uuid().optional(),
  studentId: z.string().uuid().optional(),
  status: z.enum(['NOT_SUBMITTED', 'SUBMITTED', 'LATE_SUBMITTED', 'UNDER_REVIEW', 'GRADED']).optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().optional(),
});

export const submitAssignmentSchema = z.object({
  content: z.string().max(10000).optional().nullable(),
});

export const reviewSubmissionSchema = z.object({
  marks: z.number().min(0, 'Marks min 0'),
  feedback: z.string().max(2000, 'Feedback max 2000 chars').optional().nullable(),
});
