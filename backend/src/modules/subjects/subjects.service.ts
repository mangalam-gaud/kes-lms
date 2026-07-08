import { prisma } from '../../config/database';
import { SubjectRepository } from './subjects.repository';
import { AppError } from '../../middleware/errorHandler';
import { HTTP_STATUS } from '../../constants/statusCodes';
import { logger } from '../../utils/logger';
import { CreateSubjectInput, UpdateSubjectInput } from './subjects.validator';

export class SubjectService {
  private repository = new SubjectRepository();

  async list(query: {
    page?: number;
    limit?: number;
    search?: string;
    courseId?: string;
    semesterId?: string;
    status?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }) {
    return this.repository.findAll(query);
  }

  async getById(id: string) {
    const subject = await this.repository.findById(id);
    if (!subject) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, 'Subject not found');
    }
    return subject;
  }

  async create(data: CreateSubjectInput, userId: string) {
    const existing = await this.repository.findByCode(data.code, data.courseId);
    if (existing) {
      throw new AppError(HTTP_STATUS.CONFLICT, 'Subject code already exists for this course');
    }

    const subject = await this.repository.create(data as any);

    logger.info(`Subject created: ${subject.code}`, { subjectId: subject.id, userId });

    return subject;
  }

  async update(id: string, data: UpdateSubjectInput, userId: string) {
    const subject = await this.repository.findById(id);
    if (!subject) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, 'Subject not found');
    }

    if (data.code && (data.code !== subject.code || data.courseId !== subject.courseId)) {
      const existing = await this.repository.findByCode(data.code, data.courseId ?? subject.courseId ?? undefined);
      if (existing && existing.id !== id) {
        throw new AppError(HTTP_STATUS.CONFLICT, 'Subject code already exists for this course');
      }
    }

    const updated = await this.repository.update(id, data as any);

    logger.info(`Subject updated: ${updated.code}`, { subjectId: id, userId });

    return updated;
  }

  async delete(id: string, userId: string) {
    const subject = await this.repository.findById(id);
    if (!subject) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, 'Subject not found');
    }

    const chapterCount = await this.repository.countDependentChapters(id);
    if (chapterCount > 0) {
      throw new AppError(
        HTTP_STATUS.CONFLICT,
        `Cannot delete subject with ${chapterCount} chapter(s). Remove chapters first.`
      );
    }

    await this.repository.softDelete(id);

    logger.info(`Subject soft-deleted: ${subject.code}`, { subjectId: id, userId });
  }

  async restore(id: string, userId: string) {
    const subject = await prisma.subject.findUnique({ where: { id } });
    if (!subject || !subject.deletedAt) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, 'Deleted subject not found');
    }

    const restored = await this.repository.restore(id);

    logger.info(`Subject restored: ${restored.code}`, { subjectId: id, userId });

    return restored;
  }
}
