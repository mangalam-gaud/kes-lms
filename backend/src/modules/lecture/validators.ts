import { z } from 'zod';

const lectureStatusEnum = z.enum(['DRAFT', 'SCHEDULED', 'LIVE', 'COMPLETED', 'CANCELLED', 'RESCHEDULED']);
const lectureTypeEnum = z.enum(['LIVE', 'RECORDED', 'HYBRID']);

export const createLectureSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200, 'Title max 200 characters'),
  description: z.string().max(1000, 'Description max 1000 characters').optional().nullable(),
  subjectId: z.string().uuid('Invalid subject'),
  teacherId: z.string().uuid('Invalid teacher'),
  batchId: z.string().uuid('Invalid batch'),
  lectureType: lectureTypeEnum.optional(),
  scheduledAt: z.string().refine((v) => !isNaN(Date.parse(v)), 'Invalid date'),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, 'Start time must be HH:mm').optional().nullable(),
  endTime: z.string().regex(/^\d{2}:\d{2}$/, 'End time must be HH:mm').optional().nullable(),
}).refine((data) => {
  if (data.startTime && data.endTime) {
    return data.startTime < data.endTime;
  }
  return true;
}, { message: 'Start time must be before end time', path: ['endTime'] });

export const updateLectureSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(1000).optional().nullable(),
  subjectId: z.string().uuid().optional(),
  teacherId: z.string().uuid().optional(),
  batchId: z.string().uuid().optional(),
  lectureType: lectureTypeEnum.optional(),
  scheduledAt: z.string().refine((v) => !isNaN(Date.parse(v)), 'Invalid date').optional(),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, 'HH:mm').optional().nullable(),
  endTime: z.string().regex(/^\d{2}:\d{2}$/, 'HH:mm').optional().nullable(),
  status: lectureStatusEnum.optional(),
}).refine((data) => {
  if (data.startTime && data.endTime) {
    return data.startTime < data.endTime;
  }
  return true;
}, { message: 'Start time must be before end time', path: ['endTime'] });

export const rescheduleLectureSchema = z.object({
  scheduledAt: z.string().refine((v) => !isNaN(Date.parse(v)), 'Invalid date'),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, 'HH:mm'),
  endTime: z.string().regex(/^\d{2}:\d{2}$/, 'HH:mm'),
  reason: z.string().max(500).optional().nullable(),
}).refine((data) => data.startTime < data.endTime, { message: 'Start time must be before end time', path: ['endTime'] });

export const cancelLectureSchema = z.object({
  reason: z.string().max(500, 'Reason max 500 characters').optional().nullable(),
});

export const lectureQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().optional(),
  search: z.string().optional(),
  subjectId: z.string().uuid().optional(),
  teacherId: z.string().uuid().optional(),
  batchId: z.string().uuid().optional(),
  status: lectureStatusEnum.optional(),
  lectureType: lectureTypeEnum.optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
  includeDeleted: z.coerce.boolean().optional(),
});

export const calendarQuerySchema = z.object({
  view: z.enum(['day', 'week', 'month']).optional(),
  date: z.string().refine((v) => !isNaN(Date.parse(v)), 'Invalid date').optional(),
  teacherId: z.string().uuid().optional(),
  batchId: z.string().uuid().optional(),
});

export const createResourceSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200, 'Title max 200 characters'),
  description: z.string().max(1000).optional().nullable(),
  fileName: z.string().optional(),
  filePath: z.string().optional(),
  fileType: z.string().optional(),
  fileSize: z.number().int().positive().optional(),
});
