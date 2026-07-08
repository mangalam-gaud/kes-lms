import { prisma } from '../../config/database';
import { Prisma, RecordingStatus } from '@prisma/client';
import { paginationMeta } from '../../dto/response.dto';

const recordingInclude = {
  lecture: {
    select: {
      id: true,
      title: true,
      subject: { select: { id: true, name: true } },
      teacher: { select: { id: true, firstName: true, lastName: true } },
      batch: { select: { id: true, name: true } },
    },
  },
  _count: { select: { progress: true, watchEvents: true, downloads: true } },
};

export class RecordingRepository {
  async findAll(query: any) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: Prisma.RecordingWhereInput = { status: { not: 'DELETED' as RecordingStatus } };

    if (query.status) where.status = query.status as RecordingStatus;
    if (query.lectureId) where.lectureId = query.lectureId;
    if (query.search) {
      where.lecture = { title: { contains: query.search, mode: 'insensitive' } };
    }

    const orderBy: Prisma.RecordingOrderByWithRelationInput = {};
    const sortBy = query.sortBy || 'createdAt';
    const sortOrder = query.sortOrder || 'desc';
    if (['createdAt', 'duration', 'storageSize', 'status', 'watchCount', 'completionCount'].includes(sortBy)) {
      (orderBy as any)[sortBy] = sortOrder;
    } else {
      orderBy.createdAt = 'desc';
    }

    const [data, total] = await Promise.all([
      prisma.recording.findMany({ where, include: recordingInclude, skip, take: limit, orderBy }),
      prisma.recording.count({ where }),
    ]);

    return { data, meta: paginationMeta(page, limit, total) };
  }

  async findById(id: string) {
    return prisma.recording.findUnique({ where: { id }, include: recordingInclude });
  }

  async findByLectureId(lectureId: string) {
    return prisma.recording.findUnique({ where: { lectureId }, include: recordingInclude });
  }

  async create(data: Prisma.RecordingCreateInput) {
    return prisma.recording.create({ data, include: recordingInclude });
  }

  async update(id: string, data: Prisma.RecordingUpdateInput) {
    return prisma.recording.update({ where: { id }, data, include: recordingInclude });
  }

  async softDelete(id: string) {
    return prisma.recording.update({ where: { id }, data: { status: 'DELETED' as RecordingStatus } });
  }

  async getAnalytics() {
    const [totalRecordings, availableRecordings, processingRecordings, failedRecordings, storageAgg, watchAgg] = await Promise.all([
      prisma.recording.count({ where: { status: { not: 'DELETED' as RecordingStatus } } }),
      prisma.recording.count({ where: { status: 'AVAILABLE' as RecordingStatus } }),
      prisma.recording.count({ where: { status: 'PROCESSING' as RecordingStatus } }),
      prisma.recording.count({ where: { status: 'FAILED' as RecordingStatus } }),
      prisma.recording.aggregate({ _sum: { storageSize: true }, _avg: { duration: true }, where: { status: 'AVAILABLE' as RecordingStatus } }),
      prisma.recording.aggregate({ _sum: { watchCount: true, completionCount: true } }),
    ]);

    return {
      totalRecordings,
      availableRecordings,
      processingRecordings,
      failedRecordings,
      totalStorageSize: storageAgg._sum.storageSize || 0,
      averageDuration: Math.round(storageAgg._avg.duration || 0),
      totalWatchCount: watchAgg._sum.watchCount || 0,
      totalCompletionCount: watchAgg._sum.completionCount || 0,
    };
  }

  async upsertProgress(studentId: string, recordingId: string, data: { watchPercentage?: number; lastPosition?: number; completed?: boolean }) {
    const existing = await prisma.videoProgress.findUnique({
      where: { studentId_recordingId: { studentId, recordingId } },
    });

    if (existing) {
      return prisma.videoProgress.update({
        where: { id: existing.id },
        data: {
          ...(data.watchPercentage !== undefined ? { watchPercentage: data.watchPercentage } : {}),
          ...(data.lastPosition !== undefined ? { lastPosition: data.lastPosition } : {}),
          ...(data.completed !== undefined ? { completed: data.completed } : {}),
        },
      });
    }

    return prisma.videoProgress.create({
      data: {
        studentId,
        recordingId,
        watchPercentage: data.watchPercentage || 0,
        lastPosition: data.lastPosition || 0,
        completed: data.completed || false,
      },
    });
  }

  async getProgress(recordingId: string) {
    return prisma.videoProgress.findMany({
      where: { recordingId },
      include: {
        student: { select: { id: true, firstName: true, lastName: true, studentId: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async getStudentProgress(studentId: string, recordingId: string) {
    return prisma.videoProgress.findUnique({
      where: { studentId_recordingId: { studentId, recordingId } },
    });
  }

  async createWatchEvent(studentId: string, recordingId: string, eventType: string, metadata?: any) {
    return prisma.watchEvent.create({
      data: { studentId, recordingId, eventType, metadata: metadata || undefined },
    });
  }

  async getWatchEvents(recordingId: string, studentId?: string) {
    const where: Prisma.WatchEventWhereInput = { recordingId };
    if (studentId) where.studentId = studentId;
    return prisma.watchEvent.findMany({ where, orderBy: { timestamp: 'asc' } });
  }
}
