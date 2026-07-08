import { z } from 'zod';

export const pushSubscribeSchema = z.object({
  endpoint: z.string().url(),
  p256dh: z.string().min(1),
  auth: z.string().min(1),
  userAgent: z.string().optional(),
});

export const trackEventSchema = z.object({
  eventType: z.string().min(1).max(100),
  metadata: z.record(z.any()).optional(),
});

export const pushSendSchema = z.object({
  title: z.string().min(1).max(200),
  body: z.string().min(1).max(1000),
  url: z.string().optional(),
  userIds: z.array(z.string().uuid()).optional(),
});
