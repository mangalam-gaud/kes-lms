import { Request, Response, NextFunction } from 'express';
import { LearningOutcomeService } from './learning-outcomes.service';
import { successResponse } from '../../dto/response.dto';
import { HTTP_STATUS } from '../../constants/statusCodes';
import type { CreateLearningOutcomeInput, UpdateLearningOutcomeInput } from './learning-outcomes.validator';

const service = new LearningOutcomeService();

export class LearningOutcomeController {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.list(req.query);
      res.json(successResponse(result.data, 'Learning outcomes retrieved successfully', {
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
      const outcome = await service.get(req.params.id);
      res.json(successResponse(outcome, 'Learning outcome retrieved successfully'));
    } catch (err) {
      next(err);
    }
  }

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const input: CreateLearningOutcomeInput = req.body;
      const outcome = await service.create(input, req.user?.id);
      res.status(HTTP_STATUS.CREATED).json(successResponse(outcome, 'Learning outcome created successfully'));
    } catch (err) {
      next(err);
    }
  }

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const input: UpdateLearningOutcomeInput = req.body;
      const outcome = await service.update(req.params.id, input, req.user?.id);
      res.json(successResponse(outcome, 'Learning outcome updated successfully'));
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
}
