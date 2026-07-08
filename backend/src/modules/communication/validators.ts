import { z } from 'zod';

const targetAudience = z.enum(['ALL_USERS', 'ALL_STUDENTS', 'ALL_TEACHERS', 'SPECIFIC_BATCHES', 'SPECIFIC_STUDENTS', 'SPECIFIC_TEACHERS']);
const noticeStatus = z.enum(['DRAFT', 'PUBLISHED', 'SCHEDULED', 'EXPIRED', 'ARCHIVED']);
const category = z.enum(['GENERAL', 'ACADEMIC', 'EXAMINATION', 'ASSIGNMENT', 'ATTENDANCE', 'EVENT', 'PLACEMENT', 'SYSTEM', 'EMERGENCY']);
const priority = z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']);

export const createNoticeSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200, 'Max 200 characters'),
  description: z.string().min(1, 'Description is required').max(5000, 'Max 5000 characters'),
  category,
  priority: priority.optional().default('MEDIUM'),
  status: noticeStatus.optional().default('DRAFT'),
  targetAudience: targetAudience.optional().default('ALL_USERS'),
  targetIds: z.string().optional(),
  publishAt: z.string().optional().nullable(),
  expiresAt: z.string().optional().nullable(),
}).refine((d) => {
  if (d.publishAt && d.expiresAt) return new Date(d.publishAt) <= new Date(d.expiresAt);
  return true;
}, { message: 'Publish date must be before or equal to expiry date', path: ['publishAt'] });

export const updateNoticeSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().min(1).max(5000).optional(),
  category: category.optional(),
  priority: priority.optional(),
  status: noticeStatus.optional(),
  targetAudience: targetAudience.optional(),
  targetIds: z.string().optional(),
  publishAt: z.string().optional().nullable(),
  expiresAt: z.string().optional().nullable(),
});

export const noticeQuerySchema = z.object({
  search: z.string().optional(),
  category: category.optional(),
  priority: priority.optional(),
  status: noticeStatus.optional(),
  targetAudience: targetAudience.optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
  sortBy: z.string().optional().default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
});

export const notificationQuerySchema = z.object({
  search: z.string().optional(),
  type: z.string().optional(),
  status: z.enum(['UNREAD', 'READ', 'ARCHIVED']).optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});

export const preferenceSchema = z.object({
  emailNotifications: z.boolean().optional(),
  pushNotifications: z.boolean().optional(),
  assignmentAlerts: z.boolean().optional(),
  examAlerts: z.boolean().optional(),
  attendanceAlerts: z.boolean().optional(),
  generalAnnouncements: z.boolean().optional(),
});

export const communicationHistorySchema = z.object({
  userId: z.string().optional(),
  action: z.string().optional(),
  entity: z.string().optional(),
  channel: z.string().optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});

export const exportQuerySchema = z.object({
  format: z.enum(['csv', 'excel', 'pdf']).optional().default('csv'),
  category: category.optional(),
  priority: priority.optional(),
  status: noticeStatus.optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
});

export const bannerSchema = z.object({
  message: z.string().min(1, 'Message required').max(500),
  link: z.string().optional().nullable(),
  type: z.string().optional().default('INFO'),
  isActive: z.boolean().optional().default(true),
  startsAt: z.string().optional().nullable(),
  expiresAt: z.string().optional().nullable(),
});

export const pushSubscriptionSchema = z.object({
  endpoint: z.string(),
  p256dh: z.string(),
  auth: z.string(),
  userAgent: z.string().optional(),
});
