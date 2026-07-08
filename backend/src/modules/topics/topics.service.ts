import { TopicRepository } from './topics.repository';
import { AppError } from '../../middleware/errorHandler';
import { HTTP_STATUS } from '../../constants/statusCodes';
import { prisma } from '../../config/database';
import { logger } from '../../utils/logger';
import type { CreateTopicInput, UpdateTopicInput } from './topics.validator';

const repo = new TopicRepository();

export class TopicService {
  async list(query: Record<string, any>) {
    return repo.findAll(query);
  }

  async get(id: string) {
    const topic = await repo.findById(id);
    if (!topic) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, 'Topic not found');
    }
    return topic;
  }

  async create(input: CreateTopicInput, userId?: string) {
    const existing = await repo.findByNameAndChapter(input.name, input.chapterId);
    if (existing) {
      throw new AppError(HTTP_STATUS.CONFLICT, 'A topic with this name already exists in this chapter');
    }

    const orderNumber = input.orderNumber ?? (await repo.findMaxOrder(input.chapterId)) + 1;

    const topic = await repo.create({
      name: input.name,
      description: input.description || null,
      orderNumber,
      chapter: { connect: { id: input.chapterId } },
    });

    try {
      await prisma.activityLog.create({
        data: {
          userId,
          action: 'CREATE_TOPIC',
          entityType: 'SUBJECT',
          entityId: topic.id,
        },
      });
    } catch (err) {
      logger.error('Failed to log activity', err);
    }

    return topic;
  }

  async update(id: string, input: UpdateTopicInput, userId?: string) {
    const topic = await this.get(id);
    const chapterId = topic.chapterId;

    if (input.name && input.name !== topic.name) {
      const existing = await repo.findByNameAndChapter(input.name, chapterId, id);
      if (existing) {
        throw new AppError(HTTP_STATUS.CONFLICT, 'A topic with this name already exists in this chapter');
      }
    }

    const updated = await repo.update(id, {
      ...(input.name !== undefined && { name: input.name }),
      ...(input.description !== undefined && { description: input.description || null }),
      ...(input.orderNumber !== undefined && { orderNumber: input.orderNumber }),
    });

    try {
      await prisma.activityLog.create({
        data: {
          userId,
          action: 'UPDATE_TOPIC',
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
          action: 'DELETE_TOPIC',
          entityType: 'SUBJECT',
          entityId: id,
        },
      });
    } catch (err) {
      logger.error('Failed to log activity', err);
    }
  }

  async reorder(items: { id: string; orderNumber: number }[], userId?: string) {
    const result = await repo.reorder(items);

    try {
      await prisma.activityLog.create({
        data: {
          userId,
          action: 'REORDER_TOPICS',
          entityType: 'SUBJECT',
        },
      });
    } catch (err) {
      logger.error('Failed to log activity', err);
    }

    return result;
  }
}
