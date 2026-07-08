import { Request, Response, NextFunction } from 'express';
import { ChapterService } from './chapters.service';
import { successResponse } from '../../dto/response.dto';
import { HTTP_STATUS } from '../../constants/statusCodes';
import type { CreateChapterInput, UpdateChapterInput } from './chapters.validator';

const service = new ChapterService();

export class ChapterController {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.list(req.query);
      res.json(successResponse(result.data, 'Chapters retrieved successfully', {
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
      const chapter = await service.get(req.params.id);
      res.json(successResponse(chapter, 'Chapter retrieved successfully'));
    } catch (err) {
      next(err);
    }
  }

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const input: CreateChapterInput = req.body;
      const chapter = await service.create(input, req.user?.id);
      res.status(HTTP_STATUS.CREATED).json(successResponse(chapter, 'Chapter created successfully'));
    } catch (err) {
      next(err);
    }
  }

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const input: UpdateChapterInput = req.body;
      const chapter = await service.update(req.params.id, input, req.user?.id);
      res.json(successResponse(chapter, 'Chapter updated successfully'));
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
      res.json(successResponse(result, 'Chapters reordered successfully'));
    } catch (err) {
      next(err);
    }
  }
}
