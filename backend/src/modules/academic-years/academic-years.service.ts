import { AcademicYearRepository } from './academic-years.repository';
import { AppError } from '../../middleware/errorHandler';
import { HTTP_STATUS } from '../../constants/statusCodes';
import { prisma } from '../../config/database';
import { logger } from '../../utils/logger';

export class AcademicYearService {
  private repository = new AcademicYearRepository();

  async findAll(params: {
    search?: string;
    status?: string;
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }) {
    return this.repository.findAll(params);
  }

  async findById(id: string) {
    const year = await this.repository.findById(id, { department: true });
    if (!year) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, 'Academic year not found');
    }
    return year;
  }

  async create(data: {
    name: string;
    startDate: string;
    endDate: string;
    departmentId?: string;
  }, userId?: string) {
    const existing = await this.repository.findByName(data.name);
    if (existing) {
      throw new AppError(HTTP_STATUS.CONFLICT, 'Academic year with this name already exists');
    }

    const year = await this.repository.create({
      name: data.name,
      startDate: new Date(data.startDate),
      endDate: new Date(data.endDate),
      departmentId: data.departmentId || null,
    }, { department: true });

    if (userId) {
      await this.logActivity(userId, 'ACADEMIC_YEAR_CREATED', year.id, { name: year.name });
    }

    logger.info('Academic year created', { id: year.id, name: year.name });
    return year;
  }

  async update(id: string, data: {
    name?: string;
    startDate?: string;
    endDate?: string;
    departmentId?: string | null;
    status?: string;
  }, userId?: string) {
    const year = await this.repository.findById(id);
    if (!year) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, 'Academic year not found');
    }

    if (data.name && data.name !== year.name) {
      const existing = await this.repository.findByName(data.name, id);
      if (existing) {
        throw new AppError(HTTP_STATUS.CONFLICT, 'Academic year with this name already exists');
      }
    }

    const updateData: any = {};
    if (data.name !== undefined) updateData.name = data.name;
    if (data.startDate !== undefined) updateData.startDate = new Date(data.startDate);
    if (data.endDate !== undefined) updateData.endDate = new Date(data.endDate);
    if (data.departmentId !== undefined) updateData.departmentId = data.departmentId;
    if (data.status !== undefined) updateData.status = data.status;

    const updated = await this.repository.update(id, updateData, { department: true });

    if (userId) {
      await this.logActivity(userId, 'ACADEMIC_YEAR_UPDATED', id, { name: updated.name });
    }

    logger.info('Academic year updated', { id, name: updated.name });
    return updated;
  }

  async activate(id: string, userId?: string) {
    const year = await this.repository.findById(id);
    if (!year) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, 'Academic year not found');
    }

    if (year.status === 'ACTIVE') {
      throw new AppError(HTTP_STATUS.BAD_REQUEST, 'Academic year is already active');
    }

    await prisma.$transaction([
      prisma.academicYear.updateMany({
        where: { status: 'ACTIVE' },
        data: { status: 'COMPLETED' },
      }),
      prisma.academicYear.update({
        where: { id },
        data: { status: 'ACTIVE' },
      }),
    ]);

    const result = await this.repository.findById(id, { department: true });

    if (userId) {
      await this.logActivity(userId, 'ACADEMIC_YEAR_ACTIVATED', id, { name: result?.name });
    }

    logger.info('Academic year activated', { id, name: result?.name });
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
