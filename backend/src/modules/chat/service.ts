import { ChatRepository } from './repository';
import { AIRepository } from '../ai/repository';
import { prisma } from '../../config/database';
import { NotFoundError } from '../../utils/errors';
import { logger } from '../../utils/logger';
import { KnowledgeStatus } from '@prisma/client';
import crypto from 'crypto';
import { env } from '../../config/env';

const ALGORITHM = 'aes-256-gcm';
const ENCRYPTION_KEY = process.env.AI_ENCRYPTION_KEY || crypto.createHash('sha256').update(env.cookieSecret).digest('hex').slice(0, 32);

function decrypt(encrypted: string): string {
  const parts = encrypted.split(':');
  if (parts.length !== 3) throw new Error('Invalid encrypted key format');
  const [ivHex, authTagHex, data] = parts;
  const decipher = crypto.createDecipheriv(ALGORITHM, Buffer.from(ENCRYPTION_KEY, 'utf8'), Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));
  let decrypted = decipher.update(data, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

const NON_ACADEMIC_KEYWORDS = [
  'write a poem', 'write a story', 'write a novel', 'write code for',
  'create a recipe', 'tell me a joke', 'play a game', 'weather',
  'stock price', 'sports score', 'celebrity', 'gambling', 'illegal',
  'crack', 'hack', 'exploit', 'porn', 'adult content', 'drug',
  'alcohol', 'weapon', 'violence', 'hate speech', 'discrimination',
];

const chatRepo = new ChatRepository();
const aiRepo = new AIRepository();

export class ChatService {
  async sendMessage(userId: string, sessionId: string | undefined, message: string) {
    if (!sessionId) {
      const title = message.length > 100 ? message.slice(0, 97) + '...' : message;
      const session = await chatRepo.createSession({ userId, title });
      sessionId = session.id;
    }

    const session = await chatRepo.findSessionById(sessionId);
    if (!session || session.userId !== userId) throw new NotFoundError('Session not found');

    await chatRepo.createMessage({
      sessionId,
      role: 'user',
      message,
      tokenCount: message.length,
    });

    const provider = await aiRepo.findActiveProvider();
    if (!provider) {
      const refusal = 'No AI provider is currently active. Please contact your administrator.';
      await chatRepo.createMessage({ sessionId, role: 'assistant', message: refusal, tokenCount: refusal.length });
      return { sessionId, message: refusal, sources: [] };
    }

    if (this.isNonAcademicRequest(message)) {
      const refusal = this.buildRefusalResponse();
      await chatRepo.createMessage({ sessionId, role: 'assistant', message: refusal, tokenCount: refusal.length });
      return { sessionId, message: refusal, sources: [] };
    }

    const ragContext = await this.retrieveContext(message);

    const history = await chatRepo.findMessagesBySession(sessionId);
    const response = await this.callProvider(provider.id, message, history, ragContext.contextText);

    const sources = ragContext.sources;
    await chatRepo.createMessage({
      sessionId,
      role: 'assistant',
      message: response,
      sources: sources.length > 0 ? sources : undefined,
      tokenCount: response.length,
    });

    const count = await chatRepo.getSessionMessageCount(sessionId);
    if (count === 2) {
      const newTitle = message.length > 80 ? message.slice(0, 77) + '...' : message;
      await chatRepo.updateSession(sessionId, { title: newTitle, providerUsed: provider.providerName });
    } else {
      await chatRepo.updateSession(sessionId, { providerUsed: provider.providerName });
    }

    await aiRepo.updateProviderStatus(provider.id, provider.status as any);
    await aiRepo.createEvent(provider.id, 'USAGE', `Chat message from user ${userId}`);

    return { sessionId, message: response, sources };
  }

  async *streamMessage(userId: string, sessionId: string | undefined, message: string) {
    if (!sessionId) {
      const title = message.length > 100 ? message.slice(0, 97) + '...' : message;
      const session = await chatRepo.createSession({ userId, title });
      sessionId = session.id;
    }

    const session = await chatRepo.findSessionById(sessionId);
    if (!session || session.userId !== userId) throw new NotFoundError('Session not found');

    yield { type: 'meta', sessionId };

    await chatRepo.createMessage({
      sessionId,
      role: 'user',
      message,
      tokenCount: message.length,
    });

    const provider = await aiRepo.findActiveProvider();
    if (!provider) {
      const refusal = 'No AI provider is currently active. Please contact your administrator.';
      await chatRepo.createMessage({ sessionId, role: 'assistant', message: refusal, tokenCount: refusal.length });
      yield { type: 'error', message: refusal };
      return;
    }

    if (this.isNonAcademicRequest(message)) {
      const refusal = this.buildRefusalResponse();
      await chatRepo.createMessage({ sessionId, role: 'assistant', message: refusal, tokenCount: refusal.length });
      yield { type: 'response', content: refusal, sources: [] };
      return;
    }

    const ragContext = await this.retrieveContext(message);

    if (ragContext.sources.length > 0) {
      yield { type: 'sources', sources: ragContext.sources };
    }

    const history = await chatRepo.findMessagesBySession(sessionId);
    const fullResponse = await this.callProvider(provider.id, message, history, ragContext.contextText);

    const words = fullResponse.split(' ');
    for (let i = 0; i < words.length; i += 3) {
      const chunk = words.slice(i, i + 3).join(' ');
      yield { type: 'token', content: chunk + ' ' };
    }

    const sources = ragContext.sources;
    await chatRepo.createMessage({
      sessionId,
      role: 'assistant',
      message: fullResponse,
      sources: sources.length > 0 ? sources : undefined,
      tokenCount: fullResponse.length,
    });

    const count = await chatRepo.getSessionMessageCount(sessionId);
    if (count === 2) {
      const newTitle = message.length > 80 ? message.slice(0, 77) + '...' : message;
      await chatRepo.updateSession(sessionId, { title: newTitle, providerUsed: provider.providerName });
    } else {
      await chatRepo.updateSession(sessionId, { providerUsed: provider.providerName });
    }

    await aiRepo.createEvent(provider.id, 'USAGE', `Streaming chat message from user ${userId}`);
    yield { type: 'done', sessionId };
  }

  private isNonAcademicRequest(message: string): boolean {
    const lower = message.toLowerCase();
    return NON_ACADEMIC_KEYWORDS.some(kw => lower.includes(kw));
  }

  private buildRefusalResponse(): string {
    return 'I am designed to assist with educational and academic questions related to KES Shroff College and the LMS. Please ask me something related to your studies, courses, assignments, or college information.';
  }

  private async retrieveContext(query: string) {
    const sources: any[] = [];
    const contextParts: string[] = [];

    const chunks = await aiRepo.searchChunks(query, 5);
    for (const c of chunks) {
      sources.push({
        title: c.knowledgeTitle,
        type: c.knowledgeType,
        content: c.content.slice(0, 200),
      });
      contextParts.push(`[Source: ${c.knowledgeTitle}]\n${c.content}`);
    }

    const notices = await this.searchNotices(query);
    for (const n of notices) {
      sources.push({ title: n.title, type: 'NOTICE', content: n.description?.slice(0, 200) || '' });
      contextParts.push(`[Notice: ${n.title}]\n${n.description || ''}`);
    }

    const subjects = await this.searchSubjects(query);
    for (const s of subjects) {
      sources.push({ title: s.name, type: 'SUBJECT', content: s.description?.slice(0, 200) || '' });
      contextParts.push(`[Subject: ${s.name}]\n${s.description || ''}`);
    }

    return {
      sources,
      contextText: contextParts.join('\n\n'),
    };
  }

  private async searchNotices(query: string) {
    return prisma.notice.findMany({
      where: {
        status: 'PUBLISHED',
        OR: [
          { title: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
        ],
      },
      take: 3,
      select: { id: true, title: true, description: true },
    });
  }

  private async searchSubjects(query: string) {
    return prisma.subject.findMany({
      where: {
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
        ],
      },
      take: 3,
      select: { id: true, name: true, description: true },
    });
  }

  private async callProvider(providerId: string, _userMessage: string, history: any[], context: string) {
    const provider = await aiRepo.findProviderById(providerId);
    if (!provider) return 'AI provider is not available.';

    const apiKey = decrypt(provider.apiKeyEncrypted);
    const baseUrl = provider.baseUrl?.replace(/\/$/, '') || '';
    const endpoint = provider.chatEndpoint || '/v1/chat/completions';

    const systemPrompt = `You are an AI assistant for KES Shroff College's Learning Management System. 
You must ONLY answer educational, academic, LMS-related, and college-related questions.
Be professional, clear, concise, and friendly.
Use the following context to answer the user's question when relevant. Always cite your sources.
If the question is not related to education, academics, the LMS, or the college, politely refuse to answer.

Available context:
${context || 'No specific context found.'}`;

    const messages = [
      { role: 'system', content: systemPrompt },
      ...history.slice(-10).map((m: any) => ({ role: m.role, content: m.message })),
    ];

    try {
      const response = await fetch(`${baseUrl}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: provider.modelName || 'gpt-3.5-turbo',
          messages,
          max_tokens: 2048,
          temperature: 0.7,
        }),
        signal: AbortSignal.timeout(60000),
      });

      if (!response.ok) {
        logger.error({ status: response.status, statusText: response.statusText }, 'AI provider API error');
        return 'I encountered an error while processing your request. Please try again later.';
      }

      const json: any = await response.json();
      return json.choices?.[0]?.message?.content || 'No response generated.';
    } catch (error: any) {
      logger.error({ error: error.message }, 'AI provider call failed');
      return 'I encountered an error while connecting to the AI service. Please try again later.';
    }
  }

  async listSessions(userId: string, query: any) {
    return chatRepo.findSessionsByUser(userId, query);
  }

  async getSession(id: string, userId: string) {
    const session = await chatRepo.findSessionById(id);
    if (!session || session.userId !== userId) throw new NotFoundError('Session not found');
    return session;
  }

  async updateSession(id: string, userId: string, data: any) {
    const session = await chatRepo.findSessionById(id);
    if (!session || session.userId !== userId) throw new NotFoundError('Session not found');
    return chatRepo.updateSession(id, data);
  }

  async deleteSession(id: string, userId: string) {
    const session = await chatRepo.findSessionById(id);
    if (!session || session.userId !== userId) throw new NotFoundError('Session not found');
    await chatRepo.deleteSession(id);
  }

  async exportSession(id: string, userId: string, _format: string) {
    const session = await chatRepo.exportSession(id);
    if (!session || session.userId !== userId) throw new NotFoundError('Session not found');

    const exportData = {
      title: session.title || 'Untitled Chat',
      createdAt: session.createdAt.toISOString(),
      messages: session.messages.map(m => ({
        role: m.role,
        message: m.message,
        sources: m.sources as any[] || [],
        createdAt: m.createdAt.toISOString(),
      })),
    };

    return exportData;
  }

  async listAllSessions(query: any) {
    return chatRepo.findAllSessions(query);
  }

  async getChatHistory(query: any) {
    return chatRepo.getChatHistory(query);
  }

  async uploadKnowledge(data: any) {
    const knowledge = await aiRepo.createKnowledge(data);
    return knowledge;
  }

  async processKnowledgeFile(knowledgeId: string, content: string) {
    const chunks = this.chunkText(content, 500);
    await aiRepo.saveChunks(knowledgeId, chunks);
    await aiRepo.updateKnowledgeStatus(knowledgeId, KnowledgeStatus.READY, content);
  }

  private chunkText(text: string, maxChunkSize: number = 500) {
    const sentences = text.match(/[^.!?\n]+[.!?\n]*/g) || [text];
    const chunks: { content: string; chunkIndex: number }[] = [];
    let currentChunk = '';
    let index = 0;

    for (const sentence of sentences) {
      if ((currentChunk + sentence).length > maxChunkSize && currentChunk.length > 0) {
        chunks.push({ content: currentChunk.trim(), chunkIndex: index++ });
        currentChunk = sentence;
      } else {
        currentChunk += sentence;
      }
    }

    if (currentChunk.trim()) {
      chunks.push({ content: currentChunk.trim(), chunkIndex: index });
    }

    return chunks;
  }
}
