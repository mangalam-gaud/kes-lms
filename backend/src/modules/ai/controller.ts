import { Request, Response, NextFunction } from 'express';
import { AIService } from './service';
import {
  batchCreateProvidersSchema,
  createProviderSchema,
  knowledgeQuerySchema,
  providerQuerySchema,
  updateProviderSchema,
} from './validators';

const service = new AIService();

export class AIController {
  async listProviders(req: Request, res: Response, next: NextFunction) {
    try {
      const query = providerQuerySchema.parse(req.query);
      const result = await service.listProviders(query);
      res.json({ success: true, data: result.data, meta: result.meta });
    } catch (err) { next(err); }
  }

  async getQueueSnapshot(_req: Request, res: Response, next: NextFunction) {
    try {
      const snapshot = await service.getQueueSnapshot();
      res.json({ success: true, data: snapshot });
    } catch (err) { next(err); }
  }

  async getProvider(req: Request, res: Response, next: NextFunction) {
    try {
      const provider = await service.getProvider(req.params.id);
      res.json({ success: true, data: provider });
    } catch (err) { next(err); }
  }

  async createProvider(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createProviderSchema.parse(req.body);
      const provider = await service.createProvider(data);
      res.status(201).json({ success: true, data: provider });
    } catch (err) { next(err); }
  }

  async batchCreateProviders(req: Request, res: Response, next: NextFunction) {
    try {
      const data = batchCreateProvidersSchema.parse(req.body);
      const result = await service.batchCreateProviders(data);
      res.status(201).json({ success: true, data: result });
    } catch (err) { next(err); }
  }

  async updateProvider(req: Request, res: Response, next: NextFunction) {
    try {
      const data = updateProviderSchema.parse(req.body);
      const provider = await service.updateProvider(req.params.id, data);
      res.json({ success: true, data: provider });
    } catch (err) { next(err); }
  }

  async deleteProvider(req: Request, res: Response, next: NextFunction) {
    try {
      await service.deleteProvider(req.params.id);
      res.json({ success: true, message: 'Provider deleted' });
    } catch (err) { next(err); }
  }

  async activateProvider(req: Request, res: Response, next: NextFunction) {
    try {
      const provider = await service.activateProvider(req.params.id);
      res.json({ success: true, data: provider });
    } catch (err) { next(err); }
  }

  async deactivateProvider(req: Request, res: Response, next: NextFunction) {
    try {
      const provider = await service.deactivateProvider(req.params.id);
      res.json({ success: true, data: provider });
    } catch (err) { next(err); }
  }

  async disableProvider(req: Request, res: Response, next: NextFunction) {
    try {
      const provider = await service.disableProvider(req.params.id);
      res.json({ success: true, data: provider });
    } catch (err) { next(err); }
  }

  async testProvider(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.testProvider(req.params.id);
      res.json({ success: true, data: result });
    } catch (err) { next(err); }
  }

  async retryProvider(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.retryAndRestoreProvider(req.params.id);
      res.json({ success: true, data: result });
    } catch (err) { next(err); }
  }

  async retryAllQuarantined(_req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.retryAllQuarantined();
      res.json({ success: true, data: result });
    } catch (err) { next(err); }
  }

  async testNextRotationSlot(_req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.testNextRotationSlot();
      res.json({ success: true, data: result });
    } catch (err) { next(err); }
  }

  async getProviderEvents(req: Request, res: Response, next: NextFunction) {
    try {
      const events = await service.getProviderEvents(req.params.id);
      res.json({ success: true, data: events });
    } catch (err) { next(err); }
  }

  async listKnowledge(req: Request, res: Response, next: NextFunction) {
    try {
      const query = knowledgeQuerySchema.parse(req.query);
      const result = await service.listKnowledge(query);
      res.json({ success: true, data: result.data, meta: result.meta });
    } catch (err) { next(err); }
  }

  async getKnowledge(req: Request, res: Response, next: NextFunction) {
    try {
      const knowledge = await service.getKnowledge(req.params.id);
      res.json({ success: true, data: knowledge });
    } catch (err) { next(err); }
  }

  async deleteKnowledge(req: Request, res: Response, next: NextFunction) {
    try {
      await service.deleteKnowledge(req.params.id);
      res.json({ success: true, message: 'Knowledge deleted' });
    } catch (err) { next(err); }
  }

  async getAnalytics(_req: Request, res: Response, next: NextFunction) {
    try {
      const analytics = await service.getAnalytics();
      res.json({ success: true, data: analytics });
    } catch (err) { next(err); }
  }

  async getKnowledgeAnalytics(req: Request, res: Response, next: NextFunction) {
    try {
      const teacherId = req.query.teacherId as string | undefined;
      const analytics = await service.getKnowledgeAnalytics(teacherId);
      res.json({ success: true, data: analytics });
    } catch (err) { next(err); }
  }
}
