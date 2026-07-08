export interface ChatRequest {
  sessionId?: string;
  message: string;
}

export interface CreateSessionInput {
  title?: string;
  providerUsed?: string;
}

export interface UpdateSessionInput {
  title?: string;
}

export interface SessionListQuery {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  message: string;
  sources?: Source[];
  tokenCount?: number;
}

export interface Source {
  title: string;
  type: string;
  content?: string;
  url?: string;
}

export interface RAGContext {
  sources: Source[];
  contextText: string;
}

export interface ExportData {
  title: string;
  createdAt: string;
  messages: { role: string; message: string; sources?: Source[]; createdAt: string }[];
}
