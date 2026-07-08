import { ChapterRepository } from './chapters.repository';
import { AppError } from '../../middleware/errorHandler';
import { HTTP_STATUS } from '../../constants/statusCodes';
import { prisma } from '../../config/database';
import { logger } from '../../utils/logger';
import type { CreateChapterInput, UpdateChapterInput } from './chapters.validator';

const repo = new ChapterRepository();

export class ChapterService {
  async list(query: Record<string, any>) {
    return repo.findAll(query);
  }

  async get(id: string) {
    const chapter = await repo.findById(id);
    if (!chapter) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, 'Chapter not found');
    }
    return chapter;
  }

  async create(input: CreateChapterInput, userId?: string) {
    const existing = await repo.findByNameAndSubject(input.name, input.subjectId);
    if (existing) {
      throw new AppError(HTTP_STATUS.CONFLICT, 'A chapter with this name already exists in this subject');
    }

    const orderNumber = input.orderNumber ?? (await repo.findMaxOrder(input.subjectId)) + 1;

    const chapter = await repo.create({
      name: input.name,
      description: input.description || null,
      orderNumber,
      subject: { connect: { id: input.subjectId } },
    });

    try {
      await prisma.activityLog.create({
        data: {
          userId,
          action: 'CREATE_CHAPTER',
          entityType: 'SUBJECT',
          entityId: chapter.id,
        },
      });
    } catch (err) {
      logger.error('Failed to log activity', err);
    }

    return chapter;
  }

  async update(id: string, input: UpdateChapterInput, userId?: string) {
    const chapter = await this.get(id);
    const subjectId = chapter.subjectId;

    if (input.name && input.name !== chapter.name) {
      const existing = await repo.findByNameAndSubject(input.name, subjectId, id);
      if (existing) {
        throw new AppError(HTTP_STATUS.CONFLICT, 'A chapter with this name already exists in this subject');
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
          action: 'UPDATE_CHAPTER',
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
          action: 'DELETE_CHAPTER',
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
          action: 'REORDER_CHAPTERS',
          entityType: 'SUBJECT',
        },
      });
    } catch (err) {
      logger.error('Failed to log activity', err);
    }

    return result;
  }
}
