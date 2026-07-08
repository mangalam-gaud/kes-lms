import { z } from 'zod';

const recordingStatusEnum = z.enum(['PROCESSING', 'AVAILABLE', 'FAILED', 'DELETED']);

export const uploadRecordingSchema = z.object({
  lectureId: z.string().uuid('Invalid lecture ID'),
});

export const updateRecordingSchema = z.object({
  resolution: z.string().optional(),
  watermarkEnabled: z.boolean().optional(),
  status: recordingStatusEnum.optional(),
});

export const recordingQuerySchema = z.object({
  lectureId: z.string().uuid().optional(),
  status: recordingStatusEnum.optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().optional(),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
});

export const updateProgressSchema = z.object({
  watchPercentage: z.number().min(0).max(100).optional(),
  lastPosition: z.number().int().min(0).optional(),
  completed: z.boolean().optional(),
});

export const watchEventSchema = z.object({
  eventType: z.enum(['play', 'pause', 'seek_backward', 'seek_forward', 'tab_hidden', 'tab_visible', 'window_blur', 'window_focus', 'heartbeat']),
  metadata: z.any().optional(),
});
