import { prisma } from '../../config/database';
import { Prisma, LectureStatus } from '@prisma/client';
import { paginationMeta } from '../../dto/response.dto';

const lectureInclude = {
  subject: { select: { id: true, name: true, code: true } },
  teacher: { select: { id: true, firstName: true, lastName: true, teacherId: true } },
  batch: { select: { id: true, name: true, code: true } },
  recording: { select: { id: true, status: true, duration: true } },
  resources: { select: { id: true, title: true, fileName: true, fileType: true, fileSize: true, createdAt: true } },
  _count: { select: { attendance: true } },
};

export class LectureRepository {
  async findAll(query: any) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: Prisma.LectureWhereInput = {};

    if (!query.includeDeleted) {
      where.status = { not: undefined };
    }

    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { subject: { name: { contains: query.search, mode: 'insensitive' } } },
        { teacher: { firstName: { contains: query.search, mode: 'insensitive' } } },
        { teacher: { lastName: { contains: query.search, mode: 'insensitive' } } },
        { batch: { name: { contains: query.search, mode: 'insensitive' } } },
      ];
    }

    if (query.subjectId) where.subjectId = query.subjectId;
    if (query.teacherId) where.teacherId = query.teacherId;
    if (query.batchId) where.batchId = query.batchId;
    if (query.status) where.status = query.status as LectureStatus;
    if (query.lectureType) where.lectureType = query.lectureType;
    if (query.dateFrom || query.dateTo) {
      where.scheduledAt = {};
      if (query.dateFrom) where.scheduledAt.gte = new Date(query.dateFrom);
      if (query.dateTo) where.scheduledAt.lte = new Date(query.dateTo);
    }

    const orderBy: Prisma.LectureOrderByWithRelationInput = {};
    const sortBy = query.sortBy || 'scheduledAt';
    const sortOrder = query.sortOrder || 'desc';
    if (['title', 'scheduledAt', 'createdAt', 'status'].includes(sortBy)) {
      (orderBy as any)[sortBy] = sortOrder;
    } else {
      orderBy.scheduledAt = 'desc';
    }

    const [data, total] = await Promise.all([
      prisma.lecture.findMany({ where, include: lectureInclude, skip, take: limit, orderBy }),
      prisma.lecture.count({ where }),
    ]);

    return { data, meta: paginationMeta(page, limit, total) };
  }

  async findById(id: string) {
    return prisma.lecture.findUnique({ where: { id }, include: lectureInclude });
  }

  async create(data: Prisma.LectureCreateInput) {
    return prisma.lecture.create({ data, include: lectureInclude });
  }

  async update(id: string, data: Prisma.LectureUpdateInput) {
    return prisma.lecture.update({ where: { id }, data, include: lectureInclude });
  }

  async delete(id: string) {
    return prisma.lecture.update({ where: { id }, data: { status: 'CANCELLED' } });
  }

  async findConflicts(teacherId: string, batchId: string, scheduledAt: Date, startTime: string, endTime: string, excludeId?: string) {
    const dateStr = scheduledAt.toISOString().split('T')[0];

    const where: Prisma.LectureWhereInput = {
      status: { in: ['SCHEDULED', 'LIVE'] },
      scheduledAt: {
        gte: new Date(`${dateStr}T00:00:00Z`),
        lte: new Date(`${dateStr}T23:59:59Z`),
      },
    };

    if (excludeId) where.id = { not: excludeId };

    const teacherOverlap: Prisma.LectureWhereInput = {
      ...where,
      teacherId,
      startTime: { lt: endTime },
      endTime: { gt: startTime },
    };

    const batchOverlap: Prisma.LectureWhereInput = {
      ...where,
      batchId,
      startTime: { lt: endTime },
      endTime: { gt: startTime },
    };

    const [teacherConflicts, batchConflicts] = await Promise.all([
      prisma.lecture.findMany({ where: teacherOverlap, include: { subject: { select: { name: true } }, batch: { select: { name: true } } } }),
      prisma.lecture.findMany({ where: batchOverlap, include: { subject: { select: { name: true } }, teacher: { select: { firstName: true, lastName: true } } } }),
    ]);

    return { teacherConflicts, batchConflicts };
  }

  async findHolidayConflicts(scheduledAt: Date) {
    const dateStr = scheduledAt.toISOString().split('T')[0];
    return prisma.holiday.findMany({
      where: {
        status: 'ACTIVE',
        startDate: { lte: new Date(`${dateStr}T23:59:59Z`) },
        endDate: { gte: new Date(`${dateStr}T00:00:00Z`) },
      },
    });
  }

  async findCalendar(query: any) {
    const where: Prisma.LectureWhereInput = { status: { in: ['SCHEDULED', 'LIVE', 'COMPLETED', 'RESCHEDULED'] } };

    if (query.teacherId) where.teacherId = query.teacherId;
    if (query.batchId) where.batchId = query.batchId;

    const baseDate = query.date ? new Date(query.date) : new Date();
    let dateFrom: Date, dateTo: Date;

    if (query.view === 'day') {
      dateFrom = new Date(baseDate);
      dateFrom.setHours(0, 0, 0, 0);
      dateTo = new Date(baseDate);
      dateTo.setHours(23, 59, 59, 999);
    } else if (query.view === 'week') {
      const day = baseDate.getDay();
      dateFrom = new Date(baseDate);
      dateFrom.setDate(baseDate.getDate() - day);
      dateFrom.setHours(0, 0, 0, 0);
      dateTo = new Date(dateFrom);
      dateTo.setDate(dateFrom.getDate() + 6);
      dateTo.setHours(23, 59, 59, 999);
    } else {
      dateFrom = new Date(baseDate.getFullYear(), baseDate.getMonth(), 1);
      dateTo = new Date(baseDate.getFullYear(), baseDate.getMonth() + 1, 0, 23, 59, 59, 999);
    }

    where.scheduledAt = { gte: dateFrom, lte: dateTo };

    return prisma.lecture.findMany({
      where,
      include: lectureInclude,
      orderBy: { scheduledAt: 'asc' },
    });
  }

  async findTeacherLectures(teacherId: string, query: any) {
    return this.findAll({ ...query, teacherId });
  }

  async findStudentLectures(studentId: string, query: any) {
    const studentBatches = await prisma.batchStudent.findMany({
      where: { studentId, leftAt: null },
      select: { batchId: true },
    });
    const batchIds = studentBatches.map((bs: { batchId: string }) => bs.batchId);
    return this.findAll({ ...query, batchId: { in: batchIds } as any });
  }

  async getAnalytics() {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayEnd = new Date(todayStart.getTime() + 86400000);

    const [
      totalLectures, todayLectures, upcomingLectures,
      completedLectures, cancelledLectures,
    ] = await Promise.all([
      prisma.lecture.count(),
      prisma.lecture.count({ where: { scheduledAt: { gte: todayStart, lt: todayEnd }, status: { not: 'CANCELLED' } } }),
      prisma.lecture.count({ where: { scheduledAt: { gte: now }, status: 'SCHEDULED' } }),
      prisma.lecture.count({ where: { status: 'COMPLETED' } }),
      prisma.lecture.count({ where: { status: 'CANCELLED' } }),
    ]);

    const avgDuration = await prisma.lecture.aggregate({ _avg: { duration: true }, where: { duration: { not: null } } });

    const recordingsAvailable = await prisma.recording.count({ where: { status: 'AVAILABLE' } });

    return {
      totalLectures,
      todayLectures,
      upcomingLectures,
      completedLectures,
      cancelledLectures,
      averageDuration: avgDuration._avg.duration || 0,
      recordingsAvailable,
    };
  }

  async addResource(lectureId: string, data: { title: string; description?: string | null; fileName: string; filePath: string; fileType: string; fileSize?: number; uploadedBy?: string }) {
    return prisma.lectureResource.create({ data: { ...data, lecture: { connect: { id: lectureId } } } as any });
  }

  async removeResource(resourceId: string) {
    return prisma.lectureResource.delete({ where: { id: resourceId } });
  }
}
