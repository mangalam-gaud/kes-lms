import { prisma } from '../../config/database';
import { CourseRepository } from './courses.repository';
import { AppError } from '../../middleware/errorHandler';
import { HTTP_STATUS } from '../../constants/statusCodes';
import { logger } from '../../utils/logger';
import { CreateCourseInput, UpdateCourseInput } from './courses.validator';

export class CourseService {
  private repository = new CourseRepository();

  async list(query: {
    page?: number;
    limit?: number;
    search?: string;
    departmentId?: string;
    status?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }) {
    return this.repository.findAll(query);
  }

  async getById(id: string) {
    const course = await this.repository.findById(id);
    if (!course) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, 'Course not found');
    }
    return course;
  }

  async create(data: CreateCourseInput, userId: string) {
    const existing = await this.repository.findByCode(data.code);
    if (existing) {
      throw new AppError(HTTP_STATUS.CONFLICT, 'Course code already exists');
    }

    const course = await this.repository.create(data as any);

    logger.info(`Course created: ${course.code}`, { courseId: course.id, userId });

    return course;
  }

  async update(id: string, data: UpdateCourseInput, userId: string) {
    const course = await this.repository.findById(id);
    if (!course) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, 'Course not found');
    }

    if (data.code && data.code !== course.code) {
      const existing = await this.repository.findByCode(data.code);
      if (existing) {
        throw new AppError(HTTP_STATUS.CONFLICT, 'Course code already exists');
      }
    }

    const updated = await this.repository.update(id, data as any);

    logger.info(`Course updated: ${updated.code}`, { courseId: id, userId });

    return updated;
  }

  async delete(id: string, userId: string) {
    const course = await this.repository.findById(id);
    if (!course) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, 'Course not found');
    }

    const subjectCount = await this.repository.countDependentSubjects(id);
    if (subjectCount > 0) {
      throw new AppError(
        HTTP_STATUS.CONFLICT,
        `Cannot delete course with ${subjectCount} active subject(s). Remove or delete subjects first.`
      );
    }

    await this.repository.softDelete(id);

    logger.info(`Course soft-deleted: ${course.code}`, { courseId: id, userId });
  }

  async restore(id: string, userId: string) {
    const course = await prisma.course.findUnique({ where: { id } });
    if (!course || !course.deletedAt) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, 'Deleted course not found');
    }

    const restored = await this.repository.restore(id);

    logger.info(`Course restored: ${restored.code}`, { courseId: id, userId });

    return restored;
  }
}
