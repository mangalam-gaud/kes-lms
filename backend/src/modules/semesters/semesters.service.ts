import { SemesterRepository } from './semesters.repository';
import { AppError } from '../../middleware/errorHandler';
import { HTTP_STATUS } from '../../constants/statusCodes';
import { prisma } from '../../config/database';
import { logger } from '../../utils/logger';

export class SemesterService {
  private repository = new SemesterRepository();

  async findAll(params: {
    search?: string;
    status?: string;
    academicYearId?: string;
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }) {
    return this.repository.findAll(params);
  }

  async findById(id: string) {
    const semester = await this.repository.findById(id, { academicYear: true });
    if (!semester) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, 'Semester not found');
    }
    return semester;
  }

  async create(data: {
    name: string;
    number: number;
    startDate: string;
    endDate: string;
    academicYearId?: string;
  }, userId?: string) {
    const existing = await this.repository.findByName(data.name);
    if (existing) {
      throw new AppError(HTTP_STATUS.CONFLICT, 'Semester with this name already exists');
    }

    if (data.academicYearId) {
      const year = await prisma.academicYear.findUnique({ where: { id: data.academicYearId } });
      if (!year) {
        throw new AppError(HTTP_STATUS.NOT_FOUND, 'Academic year not found');
      }
    }

    const semester = await this.repository.create({
      name: data.name,
      number: data.number,
      startDate: new Date(data.startDate),
      endDate: new Date(data.endDate),
      academicYearId: data.academicYearId || null,
    }, { academicYear: true });

    if (userId) {
      await this.logActivity(userId, 'SEMESTER_CREATED', semester.id, { name: semester.name });
    }

    logger.info('Semester created', { id: semester.id, name: semester.name });
    return semester;
  }

  async update(id: string, data: {
    name?: string;
    number?: number;
    startDate?: string;
    endDate?: string;
    academicYearId?: string | null;
    status?: string;
  }, userId?: string) {
    const semester = await this.repository.findById(id);
    if (!semester) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, 'Semester not found');
    }

    if (data.name && data.name !== semester.name) {
      const existing = await this.repository.findByName(data.name, id);
      if (existing) {
        throw new AppError(HTTP_STATUS.CONFLICT, 'Semester with this name already exists');
      }
    }

    if (data.academicYearId) {
      const year = await prisma.academicYear.findUnique({ where: { id: data.academicYearId } });
      if (!year) {
        throw new AppError(HTTP_STATUS.NOT_FOUND, 'Academic year not found');
      }
    }

    const updateData: any = {};
    if (data.name !== undefined) updateData.name = data.name;
    if (data.number !== undefined) updateData.number = data.number;
    if (data.startDate !== undefined) updateData.startDate = new Date(data.startDate);
    if (data.endDate !== undefined) updateData.endDate = new Date(data.endDate);
    if (data.academicYearId !== undefined) updateData.academicYearId = data.academicYearId;
    if (data.status !== undefined) updateData.status = data.status;

    const updated = await this.repository.update(id, updateData, { academicYear: true });

    if (userId) {
      await this.logActivity(userId, 'SEMESTER_UPDATED', id, { name: updated.name });
    }

    logger.info('Semester updated', { id, name: updated.name });
    return updated;
  }

  async activate(id: string, userId?: string) {
    const semester = await this.repository.findById(id);
    if (!semester) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, 'Semester not found');
    }

    if (semester.status === 'ACTIVE') {
      throw new AppError(HTTP_STATUS.BAD_REQUEST, 'Semester is already active');
    }

    await prisma.$transaction([
      prisma.semester.updateMany({
        where: {
          academicYearId: semester.academicYearId,
          status: 'ACTIVE',
          id: { not: id },
        },
        data: { status: 'COMPLETED' },
      }),
      prisma.semester.update({
        where: { id },
        data: { status: 'ACTIVE' },
      }),
    ]);

    const result = await this.repository.findById(id, { academicYear: true });

    if (userId) {
      await this.logActivity(userId, 'SEMESTER_ACTIVATED', id, { name: result?.name });
    }

    logger.info('Semester activated', { id, name: result?.name });
    return result;
  }

  private async logActivity(userId: string, action: string, entityId: string, details?: any) {
    await prisma.activityLog.create({
      data: {
        userId,
        action,
        entityId,
        details: details || undefined,
      },
    });
  }
}
