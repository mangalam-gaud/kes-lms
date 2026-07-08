import { AIProviderStatus, KnowledgeType, KnowledgeStatus } from '@prisma/client';

export interface CreateProviderInput {
  providerName: string;
  displayName: string;
  apiKey: string;
  baseUrl?: string;
  chatEndpoint?: string;
  modelName?: string;
  priority?: number;
  healthCheckInterval?: number;
}

export interface UpdateProviderInput {
  displayName?: string;
  apiKey?: string;
  baseUrl?: string;
  chatEndpoint?: string;
  modelName?: string;
  priority?: number;
  isEnabled?: boolean;
  healthCheckInterval?: number;
}

export interface ProviderListQuery {
  page?: number;
  limit?: number;
  status?: AIProviderStatus;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface KnowledgeListQuery {
  page?: number;
  limit?: number;
  type?: KnowledgeType;
  status?: KnowledgeStatus;
  search?: string;
  teacherId?: string;
}

export interface UploadKnowledgeInput {
  title: string;
  type: KnowledgeType;
  fileName?: string;
  filePath?: string;
  fileSize?: number;
  fileType?: string;
  sourceUrl?: string;
  content?: string;
  teacherId?: string;
}

export interface AnalyticsResult {
  totalProviders: number;
  activeProvider: string | null;
  totalChats: number;
  totalMessages: number;
  providerUsage: { providerName: string; count: number }[];
  averageResponseTime: number;
  totalKnowledge: number;
  knowledgeByType: { type: string; count: number }[];
  failedRequests: number;
  topQuestions: { question: string; count: number }[];
}
