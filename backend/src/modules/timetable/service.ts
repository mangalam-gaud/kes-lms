import { prisma } from '../../config/database';
import { TimetableRepository } from './repository';
import { AppError } from '../../middleware/errorHandler';
import { HTTP_STATUS } from '../../constants/statusCodes';
import { logger } from '../../utils/logger';
import { CreateTimetableInput, UpdateTimetableInput, TimetableQueryInput } from './validators';
import { EntityType } from '@prisma/client';

export class TimetableService {
  private repository = new TimetableRepository();

  async list(query: TimetableQueryInput) {
    return this.repository.findAll(query);
  }

  async getById(id: string) {
    const entry = await this.repository.findById(id);
    if (!entry) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Timetable entry not found');
    return entry;
  }

  async create(data: CreateTimetableInput, userId: string, ipAddress?: string) {
    const [batch, subject, teacher] = await Promise.all([
      prisma.batch.findUnique({ where: { id: data.batchId } }),
      prisma.subject.findUnique({ where: { id: data.subjectId } }),
      prisma.teacherProfile.findUnique({ where: { id: data.teacherId } }),
    ]);

    if (!batch) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Batch not found');
    if (!subject) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Subject not found');
    if (!teacher) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Teacher not found');

    const conflicts = await this.repository.findConflicts(
      data.batchId, data.teacherId, data.dayOfWeek,
      data.startTime, data.endTime, data.room
    );

    if (conflicts.length > 0) {
      const details = conflicts.map((c) => {
        if (c.batchId === data.batchId) return `Batch "${c.batch.name}" already has ${c.subject.name} at ${c.startTime}-${c.endTime}`;
        if (c.teacherId === data.teacherId) return `Teacher ${c.teacher.firstName} ${c.teacher.lastName} already has ${c.subject.name} at ${c.startTime}-${c.endTime}`;
        return `Room ${c.room} already booked for ${c.subject.name} at ${c.startTime}-${c.endTime}`;
      });
      throw new AppError(HTTP_STATUS.CONFLICT, `Schedule conflict: ${details.join('; ')}`);
    }

    const entry = await this.repository.create({
      batch: { connect: { id: data.batchId } },
      subject: { connect: { id: data.subjectId } },
      teacher: { connect: { id: data.teacherId } },
      dayOfWeek: data.dayOfWeek,
      startTime: data.startTime,
      endTime: data.endTime,
      room: data.room || null,
      effectiveFrom: data.effectiveFrom ? new Date(data.effectiveFrom) : null,
      effectiveTo: data.effectiveTo ? new Date(data.effectiveTo) : null,
    });

    await prisma.activityLog.create({
      data: {
        userId, action: 'TIMETABLE_CREATED', entityType: EntityType.TIMETABLE, entityId: entry.id,
        ipAddress, details: { batchId: data.batchId, subjectId: data.subjectId, teacherId: data.teacherId },
      },
    });

    logger.info(`Timetable entry created`, { entryId: entry.id, userId });
    return entry;
  }

  async update(id: string, data: UpdateTimetableInput, userId: string, ipAddress?: string) {
    const existing = await this.repository.findById(id);
    if (!existing) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Timetable entry not found');

    const updateData: Record<string, any> = {};
    if (data.subjectId !== undefined) updateData.subjectId = data.subjectId;
    if (data.teacherId !== undefined) updateData.teacherId = data.teacherId;
    if (data.dayOfWeek !== undefined) updateData.dayOfWeek = data.dayOfWeek;
    if (data.startTime !== undefined) updateData.startTime = data.startTime;
    if (data.endTime !== undefined) updateData.endTime = data.endTime;
    if (data.room !== undefined) updateData.room = data.room;
    if (data.status !== undefined) updateData.status = data.status;
    if (data.effectiveFrom !== undefined) updateData.effectiveFrom = data.effectiveFrom ? new Date(data.effectiveFrom) : null;
    if (data.effectiveTo !== undefined) updateData.effectiveTo = data.effectiveTo ? new Date(data.effectiveTo) : null;

    const updated = await this.repository.update(id, updateData);

    await prisma.activityLog.create({
      data: {
        userId, action: 'TIMETABLE_UPDATED', entityType: EntityType.TIMETABLE, entityId: id,
        ipAddress, details: {},
      },
    });

    return updated;
  }

  async delete(id: string, userId: string, ipAddress?: string) {
    const entry = await this.repository.findById(id);
    if (!entry) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Timetable entry not found');

    await this.repository.delete(id);

    await prisma.activityLog.create({
      data: {
        userId, action: 'TIMETABLE_DELETED', entityType: EntityType.TIMETABLE, entityId: id,
        ipAddress, details: {},
      },
    });
  }

  async reschedule(id: string, data: { dayOfWeek: number; startTime: string; endTime: string; reason?: string }, userId: string, ipAddress?: string) {
    const existing = await this.repository.findById(id);
    if (!existing) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Timetable entry not found');

    const conflicts = await this.repository.findConflicts(
      existing.batchId, existing.teacherId, data.dayOfWeek,
      data.startTime, data.endTime, existing.room, id
    );

    if (conflicts.length > 0) {
      const details = conflicts.map((c) => {
        if (c.batchId === existing.batchId) return `Batch "${c.batch.name}" already has ${c.subject.name} at ${c.startTime}-${c.endTime}`;
        return `Teacher ${c.teacher.firstName} ${c.teacher.lastName} already has ${c.subject.name} at ${c.startTime}-${c.endTime}`;
      });
      throw new AppError(HTTP_STATUS.CONFLICT, `Schedule conflict: ${details.join('; ')}`);
    }

    const newEntry = await this.repository.create({
      batch: { connect: { id: existing.batchId } },
      subject: { connect: { id: existing.subjectId } },
      teacher: { connect: { id: existing.teacherId } },
      dayOfWeek: data.dayOfWeek,
      startTime: data.startTime,
      endTime: data.endTime,
      room: existing.room,
      status: 'ACTIVE',
    });

    await this.repository.update(id, {
      status: 'RESCHEDULED',
      rescheduledTo: { connect: { id: newEntry.id } },
      ...(data.reason ? { cancelReason: data.reason } : {}),
    } as any);

    await prisma.activityLog.create({
      data: {
        userId, action: 'TIMETABLE_RESCHEDULED', entityType: EntityType.TIMETABLE, entityId: id,
        ipAddress, details: { newEntryId: newEntry.id, reason: data.reason },
      },
    });

    logger.info(`Timetable rescheduled`, { entryId: id, newEntryId: newEntry.id, userId });
    return { old: await this.repository.findById(id), new: newEntry };
  }

  async cancel(id: string, reason: string, userId: string, ipAddress?: string) {
    const entry = await this.repository.findById(id);
    if (!entry) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Timetable entry not found');

    await this.repository.update(id, { status: 'CANCELLED', cancelReason: reason });

    await prisma.activityLog.create({
      data: {
        userId, action: 'TIMETABLE_CANCELLED', entityType: EntityType.TIMETABLE, entityId: id,
        ipAddress, details: { reason },
      },
    });

    logger.info(`Timetable cancelled`, { entryId: id, userId });
    return this.repository.findById(id);
  }

  async getByBatchAndDay(batchId: string, dayOfWeek: number) {
    return this.repository.findByBatchAndDay(batchId, dayOfWeek);
  }

  async getTeacherTimetable(teacherId: string) {
    return this.repository.getTeacherTimetable(teacherId);
  }

  async getStudentTimetable(batchId: string) {
    return this.repository.getStudentTimetable(batchId);
  }
}
