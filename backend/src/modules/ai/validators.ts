import { z } from 'zod';
import { AI_GUARDRAIL_LIMITS } from './guardrails';

export const createProviderSchema = z.object({
  providerName: z.string().min(2).max(100),
  displayName: z.string().min(2).max(100),
  apiKey: z.string().min(1),
  baseUrl: z.string().url().optional().or(z.literal('')),
  chatEndpoint: z.string().optional().or(z.literal('')),
  modelName: z.string().optional().or(z.literal('')),
  priority: z.number().int().min(1).max(100).optional(),
  healthCheckInterval: z.number().int().min(60).max(3600).optional(),
  joinQueue: z.boolean().optional(),
});

export const batchCreateProvidersSchema = z.object({
  baseProviderName: z.string().min(2).max(80),
  displayPrefix: z.string().min(2).max(80),
  baseUrl: z.string().url().optional().or(z.literal('')),
  chatEndpoint: z.string().optional().or(z.literal('')),
  modelName: z.string().optional().or(z.literal('')),
  priority: z.number().int().min(1).max(100).optional(),
  healthCheckInterval: z.number().int().min(60).max(3600).optional(),
  joinQueue: z.boolean().optional().default(true),
  entries: z
    .array(
      z.object({
        label: z.string().min(1).max(100).optional(),
        apiKey: z.string().min(1),
        modelName: z.string().optional().or(z.literal('')),
      })
    )
    .min(1)
    .max(AI_GUARDRAIL_LIMITS.MAX_BATCH_KEYS),
});

export const updateProviderSchema = z.object({
  displayName: z.string().min(2).max(100).optional(),
  apiKey: z.string().min(1).optional(),
  baseUrl: z.string().url().optional().or(z.literal('')),
  chatEndpoint: z.string().optional().or(z.literal('')),
  modelName: z.string().optional().or(z.literal('')),
  priority: z.number().int().min(1).max(100).optional(),
  isEnabled: z.boolean().optional(),
  healthCheckInterval: z.number().int().min(60).max(3600).optional(),
});

export const providerQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  status: z.string().optional(),
  search: z.string().optional(),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional().default('asc'),
});

export const knowledgeQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  type: z.string().optional(),
  status: z.string().optional(),
  search: z.string().optional(),
  teacherId: z.string().optional(),
});
