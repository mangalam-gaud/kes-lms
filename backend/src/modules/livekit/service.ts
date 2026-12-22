import { AccessToken, RoomServiceClient, WebhookReceiver } from 'livekit-server-sdk';
import { prisma } from '../../config/database';
import { env } from '../../config/env';
import { AppError } from '../../middleware/errorHandler';
import { HTTP_STATUS } from '../../constants/statusCodes';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ROOM_PREFIX = 'kes-lecture-';
const IDENTITY_PREFIX = 'user:';
const LATE_THRESHOLD_MS = 10 * 60 * 1000;

interface AuthUser {
  id: string;
  role: string;
}

export class LiveKitService {
  isConfigured(): boolean {
    return Boolean(env.livekitUrl && env.livekitApiKey && env.livekitApiSecret);
  }

  getRoomName(lectureId: string): string {
    return `${ROOM_PREFIX}${lectureId}`;
  }

  private parseLectureIdFromRoom(roomName?: string): string | null {
    if (!roomName || !roomName.startsWith(ROOM_PREFIX)) return null;
    const id = roomName.slice(ROOM_PREFIX.length);
    return UUID_REGEX.test(id) ? id : null;
  }

  private parseUserIdFromIdentity(identity?: string): string | null {
    if (!identity || !identity.startsWith(IDENTITY_PREFIX)) return null;
    const id = identity.slice(IDENTITY_PREFIX.length);
    return UUID_REGEX.test(id) ? id : null;
  }

  private getHttpUrl(): string {
    if (env.livekitUrl.startsWith('wss://')) {
      return `https://${env.livekitUrl.slice(6)}`;
    }
    if (env.livekitUrl.startsWith('ws://')) {
      return `http://${env.livekitUrl.slice(5)}`;
    }
    return env.livekitUrl;
  }

  private getRoomService(): RoomServiceClient {
    return new RoomServiceClient(this.getHttpUrl(), env.livekitApiKey, env.livekitApiSecret);
  }

  getStatus() {
    let host: string | undefined;
    if (env.livekitUrl) {
      try {
        host = new URL(env.livekitUrl).host;
      } catch {
        host = undefined;
      }
    }
    return {
      configured: this.isConfigured(),
      host: this.isConfigured() ? host : undefined,
    };
  }

  private assertConfigured(): void {
    if (!this.isConfigured()) {
      throw new AppError(
        HTTP_STATUS.SERVICE_UNAVAILABLE,
        'Live video classroom is not configured yet. Set LIVEKIT_URL, LIVEKIT_API_KEY, and LIVEKIT_API_SECRET in backend/.env.'
      );
    }
  }

  private assertUuid(value: string, label: string): void {
    if (!UUID_REGEX.test(value)) {
      throw new AppError(HTTP_STATUS.BAD_REQUEST, `Invalid ${label}`);
    }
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
    this.assertConfigured();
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

    const tokenBuilder = new AccessToken(env.livekitApiKey, env.livekitApiSecret, {
      identity,
      name: displayName,
      ttl: '2h',
      metadata: JSON.stringify({
        role: user.role,
        userId: user.id,
      }),
    });

    tokenBuilder.addGrant({
      roomJoin: true,
      room: roomName,
      canSubscribe: true,
      canPublishData: true,
      canPublish: isHost,
      roomAdmin: isHost,
    });

    const token = await tokenBuilder.toJwt();

    return {
      token,
      serverUrl: env.livekitUrl,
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

  async setParticipantPublishPermission(
    lectureId: string,
    targetIdentity: string,
    allowPublish: boolean,
    requester: AuthUser
  ) {
    this.assertConfigured();
    this.assertUuid(lectureId, 'lecture ID');

    const targetUserId = this.parseUserIdFromIdentity(targetIdentity);
    if (!targetUserId) {
      throw new AppError(HTTP_STATUS.BAD_REQUEST, 'Invalid participant identity');
    }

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
      throw new AppError(HTTP_STATUS.FORBIDDEN, 'Only the class host or admin can update speaker permissions');
    }

    const roomService = this.getRoomService();
    await roomService.updateParticipant(this.getRoomName(lectureId), targetIdentity, {
      permission: {
        canSubscribe: true,
        canPublishData: true,
        canPublish: allowPublish,
      },
    });

    return {
      lectureId,
      identity: targetIdentity,
      canPublish: allowPublish,
    };
  }

  async endRoom(lectureId: string): Promise<void> {
    if (!this.isConfigured()) return;
    try {
      const roomService = this.getRoomService();
      await roomService.deleteRoom(this.getRoomName(lectureId));
    } catch {
      // Room may already be closed or never created; ending lecture should still succeed
    }
  }

  async handleWebhook(rawBody: string, authHeader?: string): Promise<{ handled: boolean; event?: string }> {
    this.assertConfigured();

    if (!authHeader) {
      throw new AppError(HTTP_STATUS.UNAUTHORIZED, 'Missing LiveKit webhook authorization header');
    }

    let event: Awaited<ReturnType<WebhookReceiver['receive']>>;
    try {
      const receiver = new WebhookReceiver(env.livekitApiKey, env.livekitApiSecret);
      event = await receiver.receive(rawBody, authHeader);
    } catch {
      throw new AppError(HTTP_STATUS.UNAUTHORIZED, 'Invalid LiveKit webhook signature');
    }

    const eventName = event.event;
    if (eventName !== 'participant_joined' && eventName !== 'participant_left') {
      return { handled: false, event: eventName };
    }

    const lectureId = this.parseLectureIdFromRoom(event.room?.name);
    const userId = this.parseUserIdFromIdentity(event.participant?.identity);

    if (!lectureId || !userId) {
      return { handled: false, event: eventName };
    }

    const student = await prisma.studentProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!student) {
      // Teacher/Admin join/leave events do not record student attendance
      return { handled: false, event: eventName };
    }

    const lecture = await prisma.lecture.findUnique({
      where: { id: lectureId },
      select: { id: true, batchId: true, startedAt: true },
    });
    if (!lecture) {
      return { handled: false, event: eventName };
    }

    const enrolled = await prisma.batchStudent.findFirst({
      where: { batchId: lecture.batchId, studentId: student.id, status: 'ACTIVE' },
      select: { id: true },
    });
    if (!enrolled) {
      return { handled: false, event: eventName };
    }

    const now = new Date();
    const existing = await prisma.attendanceRecord.findUnique({
      where: {
        lectureId_studentId: { lectureId: lecture.id, studentId: student.id },
      },
    });

    if (eventName === 'participant_joined') {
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
      return { handled: true, event: eventName };
    }

    // participant_left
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

    return { handled: true, event: eventName };
  }
}

export const livekitService = new LiveKitService();
