import { LectureRepository } from './repository';
import { prisma } from '../../config/database';
import { EntityType } from '@prisma/client';
import { AppError } from '../../middleware/errorHandler';
import { HTTP_STATUS } from '../../constants/statusCodes';
import { classroomService } from '../classroom/service';

const repo = new LectureRepository();

function computeDuration(startTime: string, endTime: string): number {
  const [sh, sm] = startTime.split(':').map(Number);
  const [eh, em] = endTime.split(':').map(Number);
  return (eh * 60 + em) - (sh * 60 + sm);
}

export class LectureService {
  async list(query: any) {
    return repo.findAll(query);
  }

  async getById(id: string) {
    const lecture = await repo.findById(id);
    if (!lecture) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Lecture not found');
    return lecture;
  }

  async create(data: any, userId: string, ipAddress: string) {
    const scheduledAt = new Date(data.scheduledAt);
    const startTime = data.startTime ||
      `${String(scheduledAt.getHours()).padStart(2, '0')}:${String(scheduledAt.getMinutes()).padStart(2, '0')}`;
    const endTime = data.endTime || (() => {
      const end = new Date(scheduledAt.getTime() + 3600000);
      return `${String(end.getHours()).padStart(2, '0')}:${String(end.getMinutes()).padStart(2, '0')}`;
    })();

    const conflicts = await repo.findConflicts(data.teacherId, data.batchId, scheduledAt, startTime, endTime);
    if (conflicts.teacherConflicts.length > 0) {
      throw new AppError(HTTP_STATUS.CONFLICT, 'Teacher has a scheduling conflict at this time');
    }
    if (conflicts.batchConflicts.length > 0) {
      throw new AppError(HTTP_STATUS.CONFLICT, 'Batch has a scheduling conflict at this time');
    }

    const holidayConflicts = await repo.findHolidayConflicts(scheduledAt);
    if (holidayConflicts.length > 0) {
      throw new AppError(HTTP_STATUS.CONFLICT, `Cannot schedule on a holiday: ${holidayConflicts[0].title}`);
    }

    const duration = computeDuration(startTime, endTime);

    const lecture = await repo.create({
      title: data.title,
      description: data.description || null,
      lectureType: data.lectureType || 'LIVE',
      scheduledAt,
      startTime,
      endTime,
      duration: duration > 0 ? duration : null,
      status: 'SCHEDULED',
      subject: { connect: { id: data.subjectId } },
      teacher: { connect: { id: data.teacherId } },
      batch: { connect: { id: data.batchId } },
    });

    await prisma.activityLog.create({
      data: {
        userId,
        action: 'LECTURE_CREATED',
        entityType: EntityType.LECTURE,
        entityId: lecture.id,
        details: { title: lecture.title },
        ipAddress,
      },
    });

    return lecture;
  }

  async update(id: string, data: any, userId: string, ipAddress: string) {
    const existing = await repo.findById(id);
    if (!existing) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Lecture not found');
    if (existing.status === 'LIVE' || existing.status === 'COMPLETED') {
      throw new AppError(HTTP_STATUS.BAD_REQUEST, 'Cannot update a live or completed lecture');
    }

    const updateData: any = {};
    if (data.title) updateData.title = data.title;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.lectureType) updateData.lectureType = data.lectureType;

    const scheduledAt = data.scheduledAt ? new Date(data.scheduledAt) : existing.scheduledAt;
    const startTime = data.startTime || existing.startTime || '';
    const endTime = data.endTime || existing.endTime || '';

    if (data.scheduledAt || data.startTime || data.endTime) {
      const conflicts = await repo.findConflicts(
        data.teacherId || existing.teacherId,
        data.batchId || existing.batchId,
        scheduledAt, startTime, endTime, id,
      );
      if (conflicts.teacherConflicts.length > 0) {
        throw new AppError(HTTP_STATUS.CONFLICT, 'Teacher has a scheduling conflict');
      }
      if (conflicts.batchConflicts.length > 0) {
        throw new AppError(HTTP_STATUS.CONFLICT, 'Batch has a scheduling conflict');
      }
      updateData.scheduledAt = scheduledAt;
      updateData.startTime = startTime;
      updateData.endTime = endTime;
      if (startTime && endTime) {
        const duration = computeDuration(startTime, endTime);
        if (duration > 0) updateData.duration = duration;
      }
    }

    if (data.subjectId) updateData.subject = { connect: { id: data.subjectId } };
    if (data.teacherId) updateData.teacher = { connect: { id: data.teacherId } };
    if (data.batchId) updateData.batch = { connect: { id: data.batchId } };

    const lecture = await repo.update(id, updateData);

    await prisma.activityLog.create({
      data: {
        userId,
        action: 'LECTURE_UPDATED',
        entityType: EntityType.LECTURE,
        entityId: id,
        details: { title: lecture.title },
        ipAddress,
      },
    });

    return lecture;
  }

  async delete(id: string, userId: string, ipAddress: string) {
    const existing = await repo.findById(id);
    if (!existing) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Lecture not found');

    await repo.delete(id);

    await prisma.activityLog.create({
      data: {
        userId,
        action: 'LECTURE_DELETED',
        entityType: EntityType.LECTURE,
        entityId: id,
        details: { title: existing.title },
        ipAddress,
      },
    });
  }

  async startClass(id: string, userId: string, ipAddress: string) {
    const lecture = await repo.findById(id);
    if (!lecture) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Lecture not found');
    if (lecture.status !== 'SCHEDULED') {
      throw new AppError(HTTP_STATUS.BAD_REQUEST, 'Only scheduled lectures can be started');
    }

    const meetingUrl = `/classroom/${id}`;

    const updated = await repo.update(id, {
      status: 'LIVE',
      startedAt: new Date(),
      joinCode: Math.random().toString(36).substring(2, 8).toUpperCase(),
      meetingUrl,
    });

    await prisma.activityLog.create({
      data: {
        userId,
        action: 'CLASS_STARTED',
        entityType: EntityType.LECTURE,
        entityId: id,
        details: { title: lecture.title },
        ipAddress,
      },
    });

    return updated;
  }

  async endClass(id: string, userId: string, ipAddress: string) {
    const lecture = await repo.findById(id);
    if (!lecture) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Lecture not found');
    if (lecture.status !== 'LIVE') {
      throw new AppError(HTTP_STATUS.BAD_REQUEST, 'Only live lectures can be ended');
    }

    const now = new Date();
    const duration = lecture.startedAt ? Math.round((now.getTime() - lecture.startedAt.getTime()) / 60000) : lecture.duration;

    const updated = await repo.update(id, {
      status: 'COMPLETED',
      endedAt: now,
      duration,
    });

    classroomService.endRoom(id);

    await prisma.activityLog.create({
      data: {
        userId,
        action: 'CLASS_ENDED',
        entityType: EntityType.LECTURE,
        entityId: id,
        details: { title: lecture.title, duration },
        ipAddress,
      },
    });

    return updated;
  }

  async reschedule(id: string, data: any, userId: string, ipAddress: string) {
    const lecture = await repo.findById(id);
    if (!lecture) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Lecture not found');
    if (lecture.status === 'COMPLETED' || lecture.status === 'CANCELLED') {
      throw new AppError(HTTP_STATUS.BAD_REQUEST, 'Cannot reschedule a completed or cancelled lecture');
    }

    const scheduledAt = new Date(data.scheduledAt);
    const startTime = data.startTime;
    const endTime = data.endTime;

    const conflicts = await repo.findConflicts(lecture.teacherId, lecture.batchId, scheduledAt, startTime, endTime, id);
    if (conflicts.teacherConflicts.length > 0) {
      throw new AppError(HTTP_STATUS.CONFLICT, 'Teacher has a scheduling conflict');
    }
    if (conflicts.batchConflicts.length > 0) {
      throw new AppError(HTTP_STATUS.CONFLICT, 'Batch has a scheduling conflict');
    }

    const holidayConflicts = await repo.findHolidayConflicts(scheduledAt);
    if (holidayConflicts.length > 0) {
      throw new AppError(HTTP_STATUS.CONFLICT, `Cannot reschedule to a holiday: ${holidayConflicts[0].title}`);
    }

    const duration = computeDuration(startTime, endTime);

    if (lecture.status === 'RESCHEDULED') {
      const updated = await repo.update(id, {
        scheduledAt,
        startTime,
        endTime,
        duration: duration > 0 ? duration : null,
      });
      return updated;
    }

    const newLecture = await repo.create({
      title: lecture.title,
      description: lecture.description,
      lectureType: lecture.lectureType,
      scheduledAt,
      startTime,
      endTime,
      duration: duration > 0 ? duration : null,
      status: 'SCHEDULED',
      subject: { connect: { id: lecture.subjectId } },
      teacher: { connect: { id: lecture.teacherId } },
      batch: { connect: { id: lecture.batchId } },
      rescheduledFrom: { connect: { id } },
    });

    await repo.update(id, {
      status: 'RESCHEDULED',
      cancelReason: data.reason || null,
      rescheduledTo: { connect: { id: newLecture.id } },
    });

    await prisma.activityLog.create({
      data: {
        userId,
        action: 'LECTURE_RESCHEDULED',
        entityType: EntityType.LECTURE,
        entityId: id,
        details: { title: lecture.title, newLectureId: newLecture.id, reason: data.reason },
        ipAddress,
      },
    });

    return newLecture;
  }

  async cancel(id: string, data: any, userId: string, ipAddress: string) {
    const lecture = await repo.findById(id);
    if (!lecture) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Lecture not found');
    if (lecture.status === 'COMPLETED' || lecture.status === 'CANCELLED') {
      throw new AppError(HTTP_STATUS.BAD_REQUEST, 'Lecture is already completed or cancelled');
    }

    const updated = await repo.update(id, {
      status: 'CANCELLED',
      cancelReason: data.reason || null,
    });

    await prisma.activityLog.create({
      data: {
        userId,
        action: 'LECTURE_CANCELLED',
        entityType: EntityType.LECTURE,
        entityId: id,
        details: { title: lecture.title, reason: data.reason },
        ipAddress,
      },
    });

    return updated;
  }

  async getCalendar(query: any) {
    return repo.findCalendar(query);
  }

  async getAnalytics() {
    return repo.getAnalytics();
  }

  async addResource(lectureId: string, data: any, userId: string, ipAddress: string) {
    const lecture = await repo.findById(lectureId);
    if (!lecture) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Lecture not found');

    const resource = await repo.addResource(lectureId, {
      title: data.title,
      description: data.description || null,
      fileName: data.fileName,
      filePath: data.filePath,
      fileType: data.fileType,
      fileSize: data.fileSize || 0,
      uploadedBy: userId,
    });

    await prisma.activityLog.create({
      data: {
        userId,
        action: 'RESOURCE_UPLOADED',
        entityType: EntityType.LECTURE,
        entityId: lectureId,
        details: { title: data.title, fileName: data.fileName },
        ipAddress,
      },
    });

    return resource;
  }

  async removeResource(lectureId: string, resourceId: string, userId: string, ipAddress: string) {
    const entity = await repo.findById(lectureId);
    if (!entity) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Lecture not found');

    await repo.removeResource(resourceId);

    await prisma.activityLog.create({
      data: {
        userId,
        action: 'RESOURCE_REMOVED',
        entityType: EntityType.LECTURE,
        entityId: lectureId,
        details: { resourceId },
        ipAddress,
      },
    });
  }

  async export(query: any, _format: string) {
    const result = await repo.findAll({ ...query, limit: 10000 });
    return { data: result.data, meta: result.meta };
  }
}
