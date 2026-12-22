import { Request, Response, NextFunction } from 'express';
import { ChatService } from './service';
import { chatRequestSchema, updateSessionSchema, sessionQuerySchema, chatHistoryQuerySchema } from './validators';
import { prisma } from '../../config/database';
import { getUploadMiddleware, getFileUrl } from '../../middleware/upload';
import { sanitizeFilename } from '../../utils/helpers';
import { validateExternalFetchUrl } from '../ai/guardrails';
import { KnowledgeType, KnowledgeStatus } from '@prisma/client';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

const service = new ChatService();
const aiDocumentUpload = getUploadMiddleware('ai-documents');

export class ChatController {
  async sendMessage(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const { message, sessionId } = chatRequestSchema.parse(req.body);
      const result = await service.sendMessage(user.id, sessionId, message);
      res.json({ success: true, data: result });
    } catch (err) { next(err); }
  }

  async streamMessage(req: Request, res: Response, _next: NextFunction) {
    try {
      const user = (req as any).user;
      const { message, sessionId } = chatRequestSchema.parse(req.body);

      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');

      const stream = service.streamMessage(user.id, sessionId, message);
      for await (const chunk of stream) {
        if (chunk.type === 'meta') {
          res.write(`data: ${JSON.stringify({ type: 'meta', sessionId: chunk.sessionId })}\n\n`);
        } else if (chunk.type === 'sources') {
          res.write(`data: ${JSON.stringify({ type: 'sources', sources: chunk.sources })}\n\n`);
        } else if (chunk.type === 'token') {
          res.write(`data: ${JSON.stringify({ type: 'token', content: chunk.content })}\n\n`);
        } else if (chunk.type === 'error') {
          res.write(`data: ${JSON.stringify({ type: 'error', message: chunk.message })}\n\n`);
        } else if (chunk.type === 'done') {
          res.write(`data: ${JSON.stringify({ type: 'done', sessionId: chunk.sessionId })}\n\n`);
        }
      }
      res.write('data: [DONE]\n\n');
      res.end();
    } catch (err) {
      if (!res.headersSent) {
        res.write(`data: ${JSON.stringify({ type: 'error', message: 'An error occurred' })}\n\n`);
        res.write('data: [DONE]\n\n');
        res.end();
      }
    }
  }

  async listSessions(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const query = sessionQuerySchema.parse(req.query);
      const result = await service.listSessions(user.id, query);
      res.json({ success: true, data: result.data, meta: result.meta });
    } catch (err) { next(err); }
  }

  async getSession(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const session = await service.getSession(req.params.id, user.id);
      res.json({ success: true, data: session });
    } catch (err) { next(err); }
  }

  async updateSession(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const data = updateSessionSchema.parse(req.body);
      const session = await service.updateSession(req.params.id, user.id, data);
      res.json({ success: true, data: session });
    } catch (err) { next(err); }
  }

  async deleteSession(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      await service.deleteSession(req.params.id, user.id);
      res.json({ success: true, message: 'Conversation deleted' });
    } catch (err) { next(err); }
  }

  async exportSession(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const format = req.query.format as string || 'json';
      const data = await service.exportSession(req.params.id, user.id, format);

      if (format === 'txt') {
        const text = data.messages.map(m => `[${m.role.toUpperCase()}]\n${m.message}`).join('\n\n');
        res.setHeader('Content-Type', 'text/plain');
        res.setHeader('Content-Disposition', `attachment; filename="chat-${req.params.id.slice(0, 8)}.txt"`);
        res.send(text);
      } else if (format === 'md') {
        const md = `# ${data.title}\n\n${data.messages.map(m => `**${m.role.toUpperCase()}:** ${m.message}`).join('\n\n')}`;
        res.setHeader('Content-Type', 'text/markdown');
        res.setHeader('Content-Disposition', `attachment; filename="chat-${req.params.id.slice(0, 8)}.md"`);
        res.send(md);
      } else {
        res.json({ success: true, data });
      }
    } catch (err) { next(err); }
  }

  async listAllSessions(req: Request, res: Response, next: NextFunction) {
    try {
      const query = sessionQuerySchema.parse(req.query);
      const result = await service.listAllSessions(query);
      res.json({ success: true, data: result.data, meta: result.meta });
    } catch (err) { next(err); }
  }

  async getChatHistory(req: Request, res: Response, next: NextFunction) {
    try {
      const query = chatHistoryQuerySchema.parse(req.query);
      const result = await service.getChatHistory(query);
      res.json({ success: true, data: result.data, meta: result.meta });
    } catch (err) { next(err); }
  }

  async uploadKnowledge(req: Request, res: Response, next: NextFunction) {
    aiDocumentUpload.single('file')(req, res, async (err) => {
      if (err) {
        if (err instanceof multer.MulterError) {
          res.status(400).json({ success: false, message: `Upload error: ${err.message}` });
          return;
        }
        res.status(400).json({ success: false, message: err.message });
        return;
      }

      try {
        const user = (req as any).user;
        const title = req.body.title || req.file?.originalname || 'Untitled';
        const file = req.file;

        if (!file) {
          res.status(400).json({ success: false, message: 'No file uploaded' });
          return;
        }

        const filePath = getFileUrl('ai-documents', file.filename);
        const ext = path.extname(file.originalname).toLowerCase();
        const textExts = ['.txt', '.md', '.csv'];
        let content = '';

        if (textExts.includes(ext)) {
          content = fs.readFileSync(file.path, 'utf-8');
        } else {
          content = `File: ${file.originalname}\nType: ${file.mimetype}\nSize: ${file.size} bytes\nContent extraction not available for this format.`;
        }

        const knowledge = await service.uploadKnowledge({
          title: sanitizeFilename(title),
          type: 'DOCUMENT' as KnowledgeType,
          fileName: file.originalname,
          filePath,
          fileSize: file.size,
          fileType: file.mimetype,
          content: content.slice(0, 100000),
          teacherId: user.role === 'TEACHER' ? user.id : undefined,
        });

        if (content.length > 0) {
          setImmediate(() => {
            service.processKnowledgeFile(knowledge.id, content).catch(e =>
              console.error('Knowledge processing failed:', e)
            );
          });
        }

        res.status(201).json({ success: true, data: knowledge });
      } catch (err) { next(err); }
    });
  }

  async uploadWebsiteKnowledge(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const { url, title } = req.body;

      if (!url || typeof url !== 'string') {
        res.status(400).json({ success: false, message: 'URL is required' });
        return;
      }

      const urlCheck = validateExternalFetchUrl(url);
      if (!urlCheck.valid) {
        res.status(400).json({ success: false, message: urlCheck.reason || 'Invalid URL' });
        return;
      }

      const knowledge = await service.uploadKnowledge({
        title: title || url,
        type: 'WEBSITE' as KnowledgeType,
        sourceUrl: url,
        content: '',
        teacherId: user.role === 'TEACHER' ? user.id : undefined,
      });

      setImmediate(async () => {
        try {
          const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(30000) });
          const html = await response.text();
          const textContent = html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
          await service.processKnowledgeFile(knowledge.id, textContent.slice(0, 100000));
        } catch (e) {
          await prisma.aIKnowledge.update({
            where: { id: knowledge.id },
            data: { status: KnowledgeStatus.FAILED },
          });
        }
      });

      res.status(201).json({ success: true, data: knowledge });
    } catch (err) { next(err); }
  }
}
