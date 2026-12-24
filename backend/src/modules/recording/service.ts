import { prisma } from '../../config/database';
import { RecordingRepository } from './repository';
import { generateSignedUrl } from '../../utils/signedUrl';
import { BadRequestError, ForbiddenError, NotFoundError } from '../../utils/errors';
import { RecordingStatus } from '@prisma/client';

const repo = new RecordingRepository();

type RecordingActor = { id: string; role: string };

async function assertRecordingAccess(lectureId: string, user?: RecordingActor) {
  if (!user || user.role === 'ADMIN') return;

  const lecture = await prisma.lecture.findUnique({
    where: { id: lectureId },
    select: { batchId: true, teacherId: true },
  });
  if (!lecture) throw new NotFoundError('Lecture not found');

  if (user.role === 'STUDENT') {
    const profile = await prisma.studentProfile.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });
    const studentId = profile?.id ?? user.id;
    const enrolled = await prisma.batchStudent.findFirst({
      where: { batchId: lecture.batchId, studentId, status: 'ACTIVE' },
      select: { id: true },
    });
    if (!enrolled) throw new ForbiddenError('Not enrolled in this lecture batch');
    return;
  }

  if (user.role === 'TEACHER') {
    if (lecture.teacherId === user.id) return;
    const profile = await prisma.teacherProfile.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });
    if (profile?.id === lecture.teacherId) return;
    const assigned = await prisma.batchTeacher.findFirst({
      where: { batchId: lecture.batchId, teacherId: profile?.id ?? user.id, status: 'ACTIVE' },
      select: { id: true },
    });
    if (!assigned) throw new ForbiddenError('Not assigned to this lecture batch');
  }
}

export class RecordingService {
  async list(query: any) {
    return repo.findAll(query);
  }

  async getById(id: string, user?: RecordingActor) {
    const recording = await repo.findById(id);
    if (!recording) throw new NotFoundError('Recording not found');
    await assertRecordingAccess(recording.lectureId, user);
    return recording;
  }

  async getByLectureId(lectureId: string, user?: RecordingActor) {
    const recording = await repo.findByLectureId(lectureId);
    if (!recording) throw new NotFoundError('Recording not found for this lecture');
    await assertRecordingAccess(recording.lectureId, user);
    return recording;
  }

  async getPlayUrl(recordingId: string, userId: string, userRole = 'STUDENT') {
    const recording = await repo.findById(recordingId);
    if (!recording) throw new NotFoundError('Recording not found');
    await assertRecordingAccess(recording.lectureId, { id: userId, role: userRole });
    if (recording.status !== 'AVAILABLE') throw new BadRequestError('Recording is not yet available');

    const signedUrl = generateSignedUrl(recording.filePath, userId);

    await prisma.activityLog.create({
      data: {
        userId,
        entityType: 'RECORDING',
        action: 'RECORDING_ACCESSED',
        details: { recordingId, urlExpiry: 900 },
      },
    });

    return { url: signedUrl, recording };
  }

  async updateStatus(id: string, status: RecordingStatus) {
    const recording = await repo.findById(id);
    if (!recording) throw new NotFoundError('Recording not found');

    const updateData: any = { status };
    if (status === 'PROCESSING') updateData.processingStartedAt = new Date();
    if (status === 'AVAILABLE') updateData.processingCompletedAt = new Date();

    return repo.update(id, updateData);
  }

  async delete(id: string) {
    const recording = await repo.findById(id);
    if (!recording) throw new NotFoundError('Recording not found');
    return repo.softDelete(id);
  }

  async getAnalytics() {
    return repo.getAnalytics();
  }

  async updateProgress(studentId: string, recordingId: string, data: any) {
    const recording = await repo.findById(recordingId);
    if (!recording) throw new NotFoundError('Recording not found');
    await assertRecordingAccess(recording.lectureId, { id: studentId, role: 'STUDENT' });

    const profile = await prisma.studentProfile.findUnique({
      where: { userId: studentId },
      select: { id: true },
    });
    const resolvedStudentId = profile?.id ?? studentId;

    // Server-side completion check: require verified watch events or >= 80% of known duration
    const watchedSeconds = Number(data.watchedSeconds ?? data.currentTime ?? 0);
    const watchEventsCount = await prisma.watchEvent.count({
      where: { recordingId, studentId: resolvedStudentId },
    });
    const duration = recording.duration ?? 0;
    const serverCompleted =
      Boolean(data.completed) &&
      watchEventsCount > 0 &&
      (duration <= 0 || watchedSeconds >= duration * 0.8);

    const progress = await repo.upsertProgress(resolvedStudentId, recordingId, {
      ...data,
      completed: serverCompleted,
    });

    if (serverCompleted) {
      await repo.update(recordingId, { watchCount: { increment: 1 }, completionCount: { increment: 1 } });
      await this.attemptAttendanceRecovery(resolvedStudentId, recordingId);
    }

    return progress;
  }

  private async attemptAttendanceRecovery(studentId: string, recordingId: string) {
    try {
      const recording = await repo.findById(recordingId);
      if (!recording) return;

      const existing = await prisma.attendanceRecovery.findUnique({
        where: { studentId_lectureId: { studentId, lectureId: recording.lectureId } },
      });
      if (existing?.recovered) return;

      const attendance = await prisma.attendanceRecord.findFirst({
        where: { studentId, lectureId: recording.lectureId, status: { not: 'PRESENT' } },
      });

      if (attendance) {
        await prisma.attendanceRecovery.upsert({
          where: { studentId_lectureId: { studentId, lectureId: recording.lectureId } },
          create: {
            studentId,
            lectureId: recording.lectureId,
            recordingId,
            watchedPercentage: 100,
            recovered: true,
            recoveredAt: new Date(),
          },
          update: {
            watchedPercentage: 100,
            recovered: true,
            recoveredAt: new Date(),
          },
        });

        await prisma.activityLog.create({
          data: {
            userId: studentId,
            entityType: 'RECORDING',
            action: 'ATTENDANCE_RECOVERED',
            details: { lectureId: recording.lectureId, recordingId, studentId, type: 'watch_completion' },
          },
        });
      }
    } catch { /* noop */ }
  }

  async getProgress(recordingId: string) {
    return repo.getProgress(recordingId);
  }

  async getStudentProgress(studentId: string, recordingId: string) {
    return repo.getStudentProgress(studentId, recordingId);
  }

  async logWatchEvent(studentId: string, recordingId: string, eventType: string, metadata?: any) {
    return repo.createWatchEvent(studentId, recordingId, eventType, metadata);
  }

  async getWatchEvents(recordingId: string, studentId?: string) {
    return repo.getWatchEvents(recordingId, studentId);
  }

  async createFromLecture(lectureId: string, filePath: string, lectureTitle: string) {
    const existing = await repo.findByLectureId(lectureId);
    if (existing) throw new BadRequestError('Recording already exists for this lecture');

    const recording = await repo.create({
      lecture: { connect: { id: lectureId } },
      filePath,
      fileName: `${lectureTitle.replace(/[^a-zA-Z0-9]/g, '_')}_recording.mp4`,
      duration: 0,
      storageSize: 0,
      status: 'PROCESSING',
      resolution: '360p',
    } as any);

    await prisma.activityLog.create({
      data: {
        entityType: 'RECORDING',
        action: 'RECORDING_CREATED',
        details: { lectureId, recordingId: recording.id },
      },
    });

    return recording;
  }

  async getAttendanceRecoveries(lectureId?: string) {
    const where: any = {};
    if (lectureId) where.lectureId = lectureId;
    return prisma.attendanceRecovery.findMany({
      where,
      include: {
        student: { select: { id: true, firstName: true, lastName: true, studentId: true } },
        lecture: { select: { id: true, title: true } },
        recording: { select: { id: true, fileName: true } },
      },
      orderBy: { recoveredAt: 'desc' },
    });
  }
}
