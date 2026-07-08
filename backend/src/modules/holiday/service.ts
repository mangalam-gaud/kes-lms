import { prisma } from '../../config/database';
import { HolidayRepository } from './repository';
import { AppError } from '../../middleware/errorHandler';
import { HTTP_STATUS } from '../../constants/statusCodes';
import { logger } from '../../utils/logger';
import { CreateHolidayInput, UpdateHolidayInput, HolidayQueryInput } from './validators';
import { EntityType } from '@prisma/client';

export class HolidayService {
  private repository = new HolidayRepository();

  async list(query: HolidayQueryInput) {
    return this.repository.findAll(query);
  }

  async getById(id: string) {
    const holiday = await this.repository.findById(id);
    if (!holiday) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Holiday not found');
    return holiday;
  }

  async create(data: CreateHolidayInput, userId: string, ipAddress?: string) {
    const startDate = new Date(data.startDate);
    const endDate = new Date(data.endDate);

    const overlapping = await this.repository.findOverlapping(startDate, endDate);
    if (overlapping.length > 0) {
      throw new AppError(HTTP_STATUS.CONFLICT, `Overlapping holiday exists: "${overlapping[0].title}" (${overlapping[0].startDate.toISOString().split('T')[0]} to ${overlapping[0].endDate.toISOString().split('T')[0]})`);
    }

    const holiday = await this.repository.create({
      title: data.title,
      description: data.description || null,
      startDate,
      endDate,
      type: data.type as any,
    });

    await prisma.activityLog.create({
      data: {
        userId, action: 'HOLIDAY_CREATED', entityType: EntityType.HOLIDAY, entityId: holiday.id,
        ipAddress, details: { title: holiday.title, type: holiday.type },
      },
    });

    logger.info(`Holiday created: ${holiday.title}`, { holidayId: holiday.id, userId });
    return holiday;
  }

  async update(id: string, data: UpdateHolidayInput, userId: string, ipAddress?: string) {
    const existing = await this.repository.findById(id);
    if (!existing) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Holiday not found');

    const updateData: Record<string, any> = {};
    if (data.title !== undefined) updateData.title = data.title;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.type !== undefined) updateData.type = data.type;
    if (data.status !== undefined) updateData.status = data.status;

    const startDate = data.startDate ? new Date(data.startDate) : existing.startDate;
    const endDate = data.endDate ? new Date(data.endDate) : existing.endDate;
    if (data.startDate !== undefined) updateData.startDate = startDate;
    if (data.endDate !== undefined) updateData.endDate = endDate;

    if (data.startDate || data.endDate) {
      const overlapping = await this.repository.findOverlapping(startDate, endDate, id);
      if (overlapping.length > 0) {
        throw new AppError(HTTP_STATUS.CONFLICT, `Overlapping holiday exists: "${overlapping[0].title}"`);
      }
    }

    const updated = await this.repository.update(id, updateData);

    await prisma.activityLog.create({
      data: {
        userId, action: 'HOLIDAY_UPDATED', entityType: EntityType.HOLIDAY, entityId: id,
        ipAddress, details: { title: existing.title },
      },
    });

    return updated;
  }

  async delete(id: string, userId: string, ipAddress?: string) {
    const holiday = await this.repository.findById(id);
    if (!holiday) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Holiday not found');
    await this.repository.delete(id);

    await prisma.activityLog.create({
      data: {
        userId, action: 'HOLIDAY_DELETED', entityType: EntityType.HOLIDAY, entityId: id,
        ipAddress, details: { title: holiday.title },
      },
    });
  }

  async getUpcoming() {
    return this.repository.findUpcoming();
  }
}
