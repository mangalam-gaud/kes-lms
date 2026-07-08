import { prisma } from '../../config/database';
import { PAGINATION_DEFAULTS } from '../../constants';
import { Prisma } from '@prisma/client';
import { TimetableQueryInput } from './validators';

const entryInclude = {
  batch: { select: { id: true, name: true, code: true } },
  subject: { select: { id: true, name: true, code: true } },
  teacher: {
    select: { id: true, firstName: true, lastName: true, teacherId: true },
  },
  rescheduledTo: true,
};

export class TimetableRepository {
  async findAll(params: TimetableQueryInput) {
    const page = params.page || PAGINATION_DEFAULTS.PAGE;
    const limit = Math.min(params.limit || PAGINATION_DEFAULTS.LIMIT, PAGINATION_DEFAULTS.MAX_LIMIT);
    const skip = (page - 1) * limit;
    const where: Prisma.TimetableEntryWhereInput = {};

    if (params.batchId) where.batchId = params.batchId;
    if (params.subjectId) where.subjectId = params.subjectId;
    if (params.teacherId) where.teacherId = params.teacherId;
    if (params.dayOfWeek !== undefined) where.dayOfWeek = params.dayOfWeek;
    if (params.status) where.status = params.status as Prisma.EnumTimetableStatusFilter['equals'];

    const orderBy: Prisma.TimetableEntryOrderByWithRelationInput = {};
    if (params.sortBy) {
      (orderBy as Record<string, string>)[params.sortBy] = params.sortOrder || 'desc';
    } else {
      orderBy.dayOfWeek = 'asc';
    }

    const [data, total] = await Promise.all([
      prisma.timetableEntry.findMany({ where, include: entryInclude, orderBy, skip, take: limit }),
      prisma.timetableEntry.count({ where }),
    ]);

    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async findById(id: string) {
    return prisma.timetableEntry.findUnique({ where: { id }, include: entryInclude });
  }

  async create(data: Prisma.TimetableEntryCreateInput) {
    return prisma.timetableEntry.create({ data, include: entryInclude });
  }

  async update(id: string, data: Prisma.TimetableEntryUpdateInput) {
    return prisma.timetableEntry.update({ where: { id }, data, include: entryInclude });
  }

  async delete(id: string) {
    return prisma.timetableEntry.delete({ where: { id } });
  }

  async findConflicts(batchId: string, teacherId: string, dayOfWeek: number, startTime: string, endTime: string, room?: string | null, excludeId?: string) {
    const where: Prisma.TimetableEntryWhereInput = {
      dayOfWeek,
      status: 'ACTIVE',
      AND: [
        { startTime: { lt: endTime } },
        { endTime: { gt: startTime } },
      ],
      OR: [
        { batchId },
        { teacherId },
      ],
    };

    if (room) {
      (where.OR as any[]).push({ room, NOT: { room: null } });
    }

    if (excludeId) {
      where.NOT = { id: excludeId };
    }

    return prisma.timetableEntry.findMany({
      where,
      include: {
        batch: { select: { name: true } },
        subject: { select: { name: true } },
        teacher: { select: { firstName: true, lastName: true } },
      },
    });
  }

  async findByDate(date: Date) {
    const dayOfWeek = date.getDay() === 0 ? 6 : date.getDay() - 1;
    return prisma.timetableEntry.findMany({
      where: { dayOfWeek, status: 'ACTIVE' },
      include: {
        batch: { select: { id: true, name: true } },
        subject: { select: { id: true, name: true } },
        teacher: { select: { id: true, firstName: true, lastName: true } },
      },
    });
  }

  async findByBatchAndDay(batchId: string, dayOfWeek: number) {
    return prisma.timetableEntry.findMany({
      where: { batchId, dayOfWeek, status: 'ACTIVE' },
      include: {
        subject: { select: { id: true, name: true, code: true } },
        teacher: { select: { id: true, firstName: true, lastName: true } },
      },
      orderBy: { startTime: 'asc' },
    });
  }

  async getTeacherTimetable(teacherId: string) {
    return prisma.timetableEntry.findMany({
      where: { teacherId, status: 'ACTIVE' },
      include: {
        batch: { select: { id: true, name: true, code: true } },
        subject: { select: { id: true, name: true, code: true } },
      },
      orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
    });
  }

  async getStudentTimetable(batchId: string) {
    return prisma.timetableEntry.findMany({
      where: { batchId, status: 'ACTIVE' },
      include: {
        subject: { select: { id: true, name: true, code: true } },
        teacher: { select: { id: true, firstName: true, lastName: true } },
      },
      orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
    });
  }
}
