import { LearningOutcomeRepository } from './learning-outcomes.repository';
import { AppError } from '../../middleware/errorHandler';
import { HTTP_STATUS } from '../../constants/statusCodes';
import { prisma } from '../../config/database';
import { logger } from '../../utils/logger';
import type { CreateLearningOutcomeInput, UpdateLearningOutcomeInput } from './learning-outcomes.validator';

const repo = new LearningOutcomeRepository();

export class LearningOutcomeService {
  async list(query: Record<string, any>) {
    return repo.findAll(query);
  }

  async get(id: string) {
    const outcome = await repo.findById(id);
    if (!outcome) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, 'Learning outcome not found');
    }
    return outcome;
  }

  async create(input: CreateLearningOutcomeInput, userId?: string) {
    const outcome = await repo.create({
      description: input.description,
      topic: { connect: { id: input.topicId } },
    });

    try {
      await prisma.activityLog.create({
        data: {
          userId,
          action: 'CREATE_LEARNING_OUTCOME',
          entityType: 'SUBJECT',
          entityId: outcome.id,
        },
      });
    } catch (err) {
      logger.error('Failed to log activity', err);
    }

    return outcome;
  }

  async update(id: string, input: UpdateLearningOutcomeInput, userId?: string) {
    await this.get(id);

    const updated = await repo.update(id, {
      description: input.description,
    });

    try {
      await prisma.activityLog.create({
        data: {
          userId,
          action: 'UPDATE_LEARNING_OUTCOME',
          entityType: 'SUBJECT',
          entityId: id,
        },
      });
    } catch (err) {
      logger.error('Failed to log activity', err);
    }

    return updated;
  }

  async delete(id: string, userId?: string) {
    await this.get(id);
    await repo.delete(id);

    try {
      await prisma.activityLog.create({
        data: {
          userId,
          action: 'DELETE_LEARNING_OUTCOME',
          entityType: 'SUBJECT',
          entityId: id,
        },
      });
    } catch (err) {
      logger.error('Failed to log activity', err);
    }
  }
}
