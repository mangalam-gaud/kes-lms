import { z } from 'zod';

const attendanceStatusEnum = z.enum(['PRESENT', 'ABSENT', 'LATE', 'RECOVERED', 'EXCUSED']);

export const attendanceQuerySchema = z.object({
  search: z.string().optional(),
  lectureId: z.string().uuid().optional(),
  studentId: z.string().uuid().optional(),
  batchId: z.string().uuid().optional(),
  subjectId: z.string().uuid().optional(),
  teacherId: z.string().uuid().optional(),
  status: attendanceStatusEnum.optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  type: z.enum(['live', 'recovery']).optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().optional(),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
});

export const heartbeatSchema = z.object({
  lectureId: z.string().uuid(),
  activeSeconds: z.number().int().min(0).optional(),
  visible: z.boolean().optional(),
  faceDetected: z.boolean().optional(),
  interaction: z.boolean().optional(),
});

export const joinClassSchema = z.object({
  lectureId: z.string().uuid(),
  joinCode: z.string().optional(),
});

export const leaveClassSchema = z.object({
  lectureId: z.string().uuid(),
  activeSeconds: z.number().int().min(0),
  visibleSeconds: z.number().int().min(0).optional(),
  faceDetectedCount: z.number().int().min(0).optional(),
  interactionSeconds: z.number().int().min(0).optional(),
  tabSwitchCount: z.number().int().min(0).optional(),
});

export const updateAttendanceSchema = z.object({
  status: attendanceStatusEnum.optional(),
  presenceScore: z.number().min(0).max(40).optional(),
  faceScore: z.number().min(0).max(30).optional(),
  visibilityScore: z.number().min(0).max(20).optional(),
  interactionScore: z.number().min(0).max(10).optional(),
});

export const bulkAttendanceSchema = z.object({
  lectureId: z.string().uuid(),
  records: z.array(z.object({
    studentId: z.string().uuid(),
    status: attendanceStatusEnum,
    presenceScore: z.number().min(0).max(40).optional(),
    faceScore: z.number().min(0).max(30).optional(),
    visibilityScore: z.number().min(0).max(20).optional(),
    interactionScore: z.number().min(0).max(10).optional(),
  })),
});
