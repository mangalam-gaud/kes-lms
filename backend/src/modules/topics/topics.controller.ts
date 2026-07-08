import { Request, Response, NextFunction } from 'express';
import { TopicService } from './topics.service';
import { successResponse } from '../../dto/response.dto';
import { HTTP_STATUS } from '../../constants/statusCodes';
import type { CreateTopicInput, UpdateTopicInput } from './topics.validator';

const service = new TopicService();

export class TopicController {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.list(req.query);
      res.json(successResponse(result.data, 'Topics retrieved successfully', {
        page: result.page,
        limit: result.limit,
        total: result.total,
        totalPages: Math.ceil(result.total / result.limit),
      }));
    } catch (err) {
      next(err);
    }
  }

  async get(req: Request, res: Response, next: NextFunction) {
    try {
      const topic = await service.get(req.params.id);
      res.json(successResponse(topic, 'Topic retrieved successfully'));
    } catch (err) {
      next(err);
    }
  }

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const input: CreateTopicInput = req.body;
      const topic = await service.create(input, req.user?.id);
      res.status(HTTP_STATUS.CREATED).json(successResponse(topic, 'Topic created successfully'));
    } catch (err) {
      next(err);
    }
  }

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const input: UpdateTopicInput = req.body;
      const topic = await service.update(req.params.id, input, req.user?.id);
      res.json(successResponse(topic, 'Topic updated successfully'));
    } catch (err) {
      next(err);
    }
  }

  async delete(req: Request, res: Response, next: NextFunction) {
    try {
      await service.delete(req.params.id, req.user?.id);
      res.status(HTTP_STATUS.NO_CONTENT).send();
    } catch (err) {
      next(err);
    }
  }

  async reorder(req: Request, res: Response, next: NextFunction) {
    try {
      const items: { id: string; orderNumber: number }[] = req.body;
      const result = await service.reorder(items, req.user?.id);
      res.json(successResponse(result, 'Topics reordered successfully'));
    } catch (err) {
      next(err);
    }
  }
}
