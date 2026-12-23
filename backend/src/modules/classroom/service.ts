import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { prisma } from '../../config/database';
import { env } from '../../config/env';
import { AppError } from '../../middleware/errorHandler';
import { HTTP_STATUS } from '../../constants/statusCodes';
import {
  closeWebRtcRoom,
  kickWebRtcParticipant,
  listWebRtcRoomPeers,
  listWebRtcRooms,
  muteAllWebRtcStudents,
  updateWebRtcParticipantPermission,
} from './ws';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ROOM_PREFIX = 'kes-lecture-';
const DIAG_ROOM_PREFIX = 'kes-diag-';
const DIAG_ROOM_REGEX = /^kes-diag-[0-9a-f]{8}-[0-9a-f]{8}$/i;
const IDENTITY_PREFIX = 'user:';
const LATE_THRESHOLD_MS = 10 * 60 * 1000;
const RECOMMENDED_MAX_PER_ROOM = 15;

interface AuthUser {
  id: string;
  role: string;
}

export interface ManagedParticipant {
  identity: string;
  name: string;
  role: string;
  canPublish: boolean;
  isHost: boolean;
  handRaised: boolean;
  micOn: boolean;
  camOn: boolean;
}

export class ClassroomService {
  getRoomName(lectureId: string): string {
    return `${ROOM_PREFIX}${lectureId}`;
  }

  private parseUserIdFromIdentity(identity?: string): string | null {
    if (!identity || !identity.startsWith(IDENTITY_PREFIX)) return null;
    const id = identity.slice(IDENTITY_PREFIX.length);
    return UUID_REGEX.test(id) ? id : null;
  }

  getStatus() {
    return {
      mode: 'webrtc' as const,
      webrtcAvailable: true,
      wsPath: `${env.apiPrefix}/classroom/ws`,
      recommendedMaxPerRoom: RECOMMENDED_MAX_PER_ROOM,
    };
  }

  private assertUuid(value: string, label: string): void {
    if (!UUID_REGEX.test(value)) {
      throw new AppError(HTTP_STATUS.BAD_REQUEST, `Invalid ${label}`);
    }
  }

  private async assertHostOrAdmin(lectureId: string, requester: AuthUser) {
    this.assertUuid(lectureId, 'lecture ID');
    const lecture = await prisma.lecture.findUnique({
      where: { id: lectureId },
      include: { teacher: { select: { userId: true } } },
    });
    if (!lecture) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, 'Lecture not found');
    }
    const isAllowed =
      requester.role === 'ADMIN' ||
      (requester.role === 'TEACHER' && lecture.teacher.userId === requester.id);
    if (!isAllowed) {
      throw new AppError(HTTP_STATUS.FORBIDDEN, 'Only the class host or admin can manage this room');
    }
    return lecture;
  }

  private async getDisplayName(user: AuthUser): Promise<string> {
    if (user.role === 'TEACHER') {
      const teacher = await prisma.teacherProfile.findUnique({
        where: { userId: user.id },
        select: { firstName: true, lastName: true },
      });
      if (teacher) return `${teacher.firstName} ${teacher.lastName}`.trim();
    } else if (user.role === 'STUDENT') {
      const student = await prisma.studentProfile.findUnique({
        where: { userId: user.id },
        select: { firstName: true, lastName: true },
      });
      if (student) return `${student.firstName} ${student.lastName}`.trim();
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { username: true },
    });
    return dbUser?.username || user.role;
  }

  async createJoinToken(lectureId: string, user: AuthUser) {
    this.assertUuid(lectureId, 'lecture ID');

    const lecture = await prisma.lecture.findUnique({
      where: { id: lectureId },
      include: {
        subject: { select: { name: true, code: true } },
        batch: { select: { id: true, name: true } },
        teacher: { select: { userId: true, firstName: true, lastName: true } },
      },
    });

    if (!lecture) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, 'Lecture not found');
    }

    const isAdmin = user.role === 'ADMIN';
    const isOwningTeacher = user.role === 'TEACHER' && lecture.teacher.userId === user.id;
    const isHost = isAdmin || isOwningTeacher;

    if (user.role === 'TEACHER' && !isOwningTeacher) {
      throw new AppError(HTTP_STATUS.FORBIDDEN, 'You can only join live classes assigned to you');
    }

    if (user.role === 'STUDENT') {
      if (lecture.status !== 'LIVE') {
        throw new AppError(HTTP_STATUS.BAD_REQUEST, 'This class is not currently live');
      }

      const student = await prisma.studentProfile.findUnique({
        where: { userId: user.id },
        select: { id: true },
      });
      if (!student) {
        throw new AppError(HTTP_STATUS.FORBIDDEN, 'Student profile not found');
      }

      const enrollment = await prisma.batchStudent.findFirst({
        where: {
          batchId: lecture.batchId,
          studentId: student.id,
          status: 'ACTIVE',
        },
        select: { id: true },
      });
      if (!enrollment) {
        throw new AppError(HTTP_STATUS.FORBIDDEN, 'You are not enrolled in this class batch');
      }
    } else if (isHost) {
      if (lecture.status !== 'LIVE' && lecture.status !== 'SCHEDULED') {
        throw new AppError(HTTP_STATUS.BAD_REQUEST, 'This lecture has already ended or been cancelled');
      }
    } else {
      throw new AppError(HTTP_STATUS.FORBIDDEN, 'Insufficient permissions to join this class');
    }

    const roomName = this.getRoomName(lecture.id);
    const identity = `${IDENTITY_PREFIX}${user.id}`;
    const displayName = await this.getDisplayName(user);
    const token = jwt.sign(
      {
        type: 'classroom-webrtc',
        roomName,
        lectureId: lecture.id,
        userId: user.id,
        identity,
        displayName,
        role: user.role,
        canPublish: isHost,
        isHost,
      },
      env.jwtAccessSecret,
      { expiresIn: '2h' }
    );

    return {
      mode: 'webrtc' as const,
      token,
      wsPath: `${env.apiPrefix}/classroom/ws`,
      roomName,
      identity,
      displayName,
      role: user.role,
      canPublish: isHost,
      isHost,
      lecture: {
        id: lecture.id,
        title: lecture.title,
        status: lecture.status,
        joinCode: lecture.joinCode,
        startedAt: lecture.startedAt,
        subject: lecture.subject,
        batch: { name: lecture.batch.name },
        teacher: {
          firstName: lecture.teacher.firstName,
          lastName: lecture.teacher.lastName,
        },
      },
    };
  }

  async listActiveRooms(requester: AuthUser) {
    if (requester.role !== 'ADMIN' && requester.role !== 'TEACHER') {
      throw new AppError(HTTP_STATUS.FORBIDDEN, 'Insufficient permissions');
    }

    const liveLectures = await prisma.lecture.findMany({
      where: {
        status: 'LIVE',
        ...(requester.role === 'TEACHER' ? { teacher: { userId: requester.id } } : {}),
      },
      include: {
        subject: { select: { name: true, code: true } },
        batch: { select: { name: true } },
        teacher: { select: { firstName: true, lastName: true } },
      },
      orderBy: { startedAt: 'desc' },
    });

    const wsRooms = new Map(listWebRtcRooms().map((r) => [r.roomName, r]));
    return liveLectures.map((lecture) => {
      const roomName = this.getRoomName(lecture.id);
      const wsRoom = wsRooms.get(roomName);
      return {
        lectureId: lecture.id,
        roomName,
        mode: 'webrtc' as const,
        participantCount: wsRoom?.participantCount ?? 0,
        participants: (wsRoom?.peers ?? []).map((p) => ({
          identity: p.identity,
          name: p.name,
          role: p.role,
          canPublish: p.canPublish,
          isHost: p.isHost,
          handRaised: p.handRaised,
          micOn: p.micOn,
          camOn: p.camOn,
        })),
        lecture,
      };
    });
  }

  async listRoomParticipants(lectureId: string, requester: AuthUser): Promise<ManagedParticipant[]> {
    await this.assertHostOrAdmin(lectureId, requester);
    const roomName = this.getRoomName(lectureId);

    return listWebRtcRoomPeers(roomName).map((p) => ({
      identity: p.identity,
      name: p.name,
      role: p.role,
      canPublish: p.canPublish,
      isHost: p.isHost,
      handRaised: p.handRaised,
      micOn: p.micOn,
      camOn: p.camOn,
    }));
  }

  async setParticipantPublishPermission(
    lectureId: string,
    targetIdentity: string,
    allowPublish: boolean,
    requester: AuthUser
  ) {
    await this.assertHostOrAdmin(lectureId, requester);

    const targetUserId = this.parseUserIdFromIdentity(targetIdentity);
    if (!targetUserId) {
      throw new AppError(HTTP_STATUS.BAD_REQUEST, 'Invalid participant identity');
    }

    const roomName = this.getRoomName(lectureId);
    updateWebRtcParticipantPermission(roomName, targetIdentity, allowPublish);

    return {
      lectureId,
      identity: targetIdentity,
      canPublish: allowPublish,
    };
  }

  async muteAllStudents(lectureId: string, requester: AuthUser) {
    await this.assertHostOrAdmin(lectureId, requester);
    const roomName = this.getRoomName(lectureId);
    const mutedCount = muteAllWebRtcStudents(roomName);
    return { lectureId, mutedCount };
  }

  async kickParticipant(lectureId: string, targetIdentity: string, requester: AuthUser) {
    await this.assertHostOrAdmin(lectureId, requester);

    const targetUserId = this.parseUserIdFromIdentity(targetIdentity);
    if (!targetUserId) {
      throw new AppError(HTTP_STATUS.BAD_REQUEST, 'Invalid participant identity');
    }
    if (targetUserId === requester.id) {
      throw new AppError(HTTP_STATUS.BAD_REQUEST, 'You cannot remove yourself from the classroom');
    }

    const roomName = this.getRoomName(lectureId);
    kickWebRtcParticipant(roomName, targetIdentity);
    return { lectureId, identity: targetIdentity, removed: true };
  }

  endRoom(lectureId: string): void {
    const roomName = this.getRoomName(lectureId);
    closeWebRtcRoom(roomName);
  }

  async createDiagnosticToken(user: AuthUser) {
    if (user.role !== 'ADMIN') {
      throw new AppError(HTTP_STATUS.FORBIDDEN, 'Only administrators can run classroom diagnostics');
    }

    const start = Date.now();
    const userTag = user.id.replace(/[^a-f0-9]/gi, '').slice(0, 8).toLowerCase().padEnd(8, '0');
    const suffix = crypto.randomBytes(4).toString('hex');
    const roomName = `${DIAG_ROOM_PREFIX}${userTag}-${suffix}`;
    const identity = `diag:${user.id}`;
    const displayName = await this.getDisplayName(user);

    const token = jwt.sign(
      {
        type: 'classroom-diag',
        roomName,
        userId: user.id,
        identity,
        displayName: `${displayName} (Diagnostic)`,
        role: 'ADMIN',
        canPublish: true,
        isHost: true,
        diagnostic: true,
      },
      env.jwtAccessSecret,
      { expiresIn: '10m' }
    );
    const tokenMintMs = Date.now() - start;

    return {
      mode: 'webrtc' as const,
      token,
      wsPath: `${env.apiPrefix}/classroom/ws`,
      roomName,
      identity,
      expiresInSeconds: 600,
      tokenMintMs,
    };
  }

  async cleanupDiagnosticRoom(roomName: string, user: AuthUser): Promise<{ cleaned: boolean }> {
    if (user.role !== 'ADMIN') {
      throw new AppError(HTTP_STATUS.FORBIDDEN, 'Only administrators can clean up diagnostic rooms');
    }
    const userTag = user.id.replace(/[^a-f0-9]/gi, '').slice(0, 8).toLowerCase().padEnd(8, '0');
    if (!DIAG_ROOM_REGEX.test(roomName) || !roomName.startsWith(`${DIAG_ROOM_PREFIX}${userTag}-`)) {
      throw new AppError(HTTP_STATUS.BAD_REQUEST, 'Invalid diagnostic room name');
    }
    closeWebRtcRoom(roomName);
    return { cleaned: true };
  }

  async recordParticipantAttendance(
    lectureId: string,
    userId: string,
    action: 'join' | 'leave'
  ): Promise<boolean> {
    const student = await prisma.studentProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!student) return false;

    const lecture = await prisma.lecture.findUnique({
      where: { id: lectureId },
      select: { id: true, batchId: true, startedAt: true },
    });
    if (!lecture) return false;

    const enrolled = await prisma.batchStudent.findFirst({
      where: { batchId: lecture.batchId, studentId: student.id, status: 'ACTIVE' },
      select: { id: true },
    });
    if (!enrolled) return false;

    const now = new Date();
    const existing = await prisma.attendanceRecord.findUnique({
      where: {
        lectureId_studentId: { lectureId: lecture.id, studentId: student.id },
      },
    });

    if (action === 'join') {
      const isLate =
        lecture.startedAt !== null &&
        now.getTime() - lecture.startedAt.getTime() > LATE_THRESHOLD_MS;

      if (!existing) {
        await prisma.attendanceRecord.create({
          data: {
            lectureId: lecture.id,
            studentId: student.id,
            joinTime: now,
            status: isLate ? 'LATE' : 'PRESENT',
            heartbeatCount: 1,
          },
        });
      } else {
        await prisma.attendanceRecord.update({
          where: { id: existing.id },
          data: {
            joinTime: existing.joinTime ?? now,
            status: existing.status === 'ABSENT' ? (isLate ? 'LATE' : 'PRESENT') : existing.status,
            reconnectionCount: existing.leaveTime ? { increment: 1 } : existing.reconnectionCount,
            heartbeatCount: { increment: 1 },
          },
        });
      }
      return true;
    }

    if (existing) {
      const sessionStart = existing.joinTime ?? now;
      const elapsedSeconds = Math.max(
        0,
        Math.min(Math.round((now.getTime() - sessionStart.getTime()) / 1000), 12 * 3600)
      );
      await prisma.attendanceRecord.update({
        where: { id: existing.id },
        data: {
          leaveTime: now,
          activeTimeSeconds: Math.max(existing.activeTimeSeconds, elapsedSeconds),
        },
      });
    }

    return true;
  }
}

export const classroomService = new ClassroomService();
