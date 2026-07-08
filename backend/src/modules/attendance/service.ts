import { prisma } from '../../config/database';
import { AttendanceRepository } from './repository';
import { BadRequestError, NotFoundError } from '../../utils/errors';
import { AttendanceStatus } from '@prisma/client';

const repo = new AttendanceRepository();

export class AttendanceService {
  async list(query: any) {
    return repo.findAll(query);
  }

  async getById(id: string) {
    const record = await repo.findById(id);
    if (!record) throw new NotFoundError('Attendance record not found');
    return record;
  }

  async getByLecture(lectureId: string) {
    return repo.findByLecture(lectureId);
  }

  async getByStudent(studentId: string, query?: any) {
    return repo.findByStudent(studentId, query);
  }

  async joinClass(studentId: string, lectureId: string) {
    const lecture = await prisma.lecture.findUnique({ where: { id: lectureId } });
    if (!lecture) throw new NotFoundError('Lecture not found');
    if (lecture.status !== 'LIVE') throw new BadRequestError('Class is not live');

    const existing = await repo.findByLectureAndStudent(lectureId, studentId);
    if (existing) {
      return existing;
    }

    const record = await repo.upsert(lectureId, studentId, {
      joinTime: new Date(),
      status: 'PRESENT' as AttendanceStatus,
    } as any);

    await prisma.activityLog.create({
      data: {
        userId: studentId,
        entityType: 'ATTENDANCE',
        action: 'ATTENDANCE_GENERATED',
        details: { lectureId, studentId, type: 'join' },
      },
    });

    return record;
  }

  async leaveClass(studentId: string, lectureId: string, data: { activeSeconds: number; visibleSeconds?: number; faceDetectedCount?: number; interactionSeconds?: number; tabSwitchCount?: number }) {
    const record = await repo.findByLectureAndStudent(lectureId, studentId);
    if (!record) throw new NotFoundError('No attendance record found for this class');

    const lecture = await prisma.lecture.findUnique({ where: { id: lectureId } });
    const lectureDuration = (lecture?.duration || data.activeSeconds);

    const presenceScore = Math.min(40, Math.round((data.activeSeconds / Math.max(lectureDuration, 1)) * 40));
    const visibilityScore = Math.min(20, Math.round(((data.visibleSeconds || 0) / Math.max(lectureDuration, 1)) * 20));
    const faceScore = Math.min(30, Math.round(((data.faceDetectedCount || 0) / Math.max(Math.ceil(lectureDuration / 30), 1)) * 30));
    const interactionScore = Math.min(10, Math.round(((data.interactionSeconds || 0) / Math.max(lectureDuration, 1)) * 10));
    const finalScore = presenceScore + faceScore + visibilityScore + interactionScore;
    const status: AttendanceStatus = finalScore >= 50 ? 'PRESENT' : 'ABSENT';

    const updated = await repo.update(record.id, {
      leaveTime: new Date(),
      activeTimeSeconds: data.activeSeconds,
      presenceScore,
      faceScore,
      visibilityScore,
      interactionScore,
      finalScore,
      status,
    } as any);

    await prisma.activityLog.create({
      data: {
        userId: studentId,
        entityType: 'ATTENDANCE',
        action: 'ATTENDANCE_UPDATED',
        details: { lectureId, studentId, finalScore, status, type: 'leave' },
      },
    });

    return updated;
  }

  async heartbeat(studentId: string, lectureId: string, data: { activeSeconds?: number; visible?: boolean; faceDetected?: boolean; interaction?: boolean }) {
    let record = await repo.findByLectureAndStudent(lectureId, studentId);
    if (!record) {
      record = await repo.upsert(lectureId, studentId, {
        joinTime: new Date(),
        status: 'PRESENT' as AttendanceStatus,
      } as any);
    }

    const updateData: any = { heartbeatCount: { increment: 1 } };
    if (data.activeSeconds) updateData.activeTimeSeconds = data.activeSeconds;
    if (data.visible === true) updateData.visibilityScore = { increment: 0.5 };
    if (data.faceDetected === true) updateData.faceScore = { increment: 0.5 };
    if (data.interaction === true) updateData.interactionScore = { increment: 0.5 };

    return prisma.attendanceRecord.update({
      where: { id: record.id },
      data: updateData,
    });
  }

  async bulkUpdate(lectureId: string, records: Array<{ studentId: string; status: AttendanceStatus; presenceScore?: number; faceScore?: number; visibilityScore?: number; interactionScore?: number }>) {
    const lecture = await prisma.lecture.findUnique({ where: { id: lectureId } });
    if (!lecture) throw new NotFoundError('Lecture not found');

    const results = [];
    for (const r of records) {
      const finalScore = (r.presenceScore || 0) + (r.faceScore || 0) + (r.visibilityScore || 0) + (r.interactionScore || 0);
      const record = await repo.upsert(lectureId, r.studentId, {
        status: r.status,
        presenceScore: r.presenceScore || 0,
        faceScore: r.faceScore || 0,
        visibilityScore: r.visibilityScore || 0,
        interactionScore: r.interactionScore || 0,
        finalScore,
      } as any);
      results.push(record);
    }

    await prisma.activityLog.create({
      data: {
        entityType: 'ATTENDANCE',
        action: 'ATTENDANCE_UPDATED',
        details: { lectureId, count: records.length, type: 'bulk' },
      },
    });

    return results;
  }

  async getAnalytics(filters?: any) {
    return repo.getAnalytics(filters);
  }

  async getStudentAnalytics(studentId: string) {
    return repo.getStudentAnalytics(studentId);
  }

  async getRecoveryOpportunities(studentId: string) {
    return repo.getRecoveryOpportunities(studentId);
  }

  async getMonthlyTrends(year: number, month?: number) {
    return repo.getMonthlyTrends(year, month);
  }

  async getReports(filters?: any) {
    const data = await repo.findAll({ limit: 1000, ...filters });
    return data.data;
  }

  async exportData(filters?: any) {
    return this.getReports(filters);
  }
}
