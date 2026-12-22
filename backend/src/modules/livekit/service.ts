import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { AccessToken, RoomServiceClient, WebhookReceiver } from 'livekit-server-sdk';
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
} from '../classroom/ws';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ROOM_PREFIX = 'kes-lecture-';
const DIAG_ROOM_PREFIX = 'kes-diag-';
const DIAG_ROOM_REGEX = /^kes-diag-[0-9a-f]{8}-[0-9a-f]{8}$/i;
const IDENTITY_PREFIX = 'user:';
const LATE_THRESHOLD_MS = 10 * 60 * 1000;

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
    const configured = this.isConfigured();
    return {
      configured,
      mode: configured ? ('livekit' as const) : ('webrtc' as const),
      webrtcAvailable: true,
      host: configured ? host : undefined,
      recommendedMaxPerRoom: configured ? 300 : 15,
    };
  }

  private assertConfigured(): void {
    if (!this.isConfigured()) {
      throw new AppError(
        HTTP_STATUS.SERVICE_UNAVAILABLE,
        'LiveKit SFU is not configured yet. Set LIVEKIT_URL, LIVEKIT_API_KEY, and LIVEKIT_API_SECRET in backend/.env.'
      );
    }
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
    const lecturePayload = {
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
    };

    if (!this.isConfigured()) {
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
        lecture: lecturePayload,
      };
    }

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
      mode: 'livekit' as const,
      token,
      serverUrl: env.livekitUrl,
      roomName,
      identity,
      displayName,
      role: user.role,
      canPublish: isHost,
      isHost,
      lecture: lecturePayload,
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

    if (!this.isConfigured()) {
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

    const roomService = this.getRoomService();
    const sfRooms = await roomService.listRooms(liveLectures.map((l) => this.getRoomName(l.id))).catch(() => []);
    const sfByName = new Map(sfRooms.map((r) => [r.name, r]));

    return Promise.all(
      liveLectures.map(async (lecture) => {
        const roomName = this.getRoomName(lecture.id);
        const participants = await this.listLiveKitParticipantsSafe(roomService, roomName);
        const sfRoom = sfByName.get(roomName);
        return {
          lectureId: lecture.id,
          roomName,
          mode: 'livekit' as const,
          participantCount: sfRoom?.numParticipants ?? participants.length,
          participants,
          lecture,
        };
      })
    );
  }

  private async listLiveKitParticipantsSafe(
    roomService: RoomServiceClient,
    roomName: string
  ): Promise<ManagedParticipant[]> {
    try {
      const list = await roomService.listParticipants(roomName);
      return list.map((p) => {
        let role = 'STUDENT';
        try {
          const parsed = p.metadata ? (JSON.parse(p.metadata) as { role?: string }) : {};
          if (typeof parsed.role === 'string') role = parsed.role;
        } catch {
          role = 'STUDENT';
        }
        return {
          identity: p.identity,
          name: p.name || p.identity,
          role,
          canPublish: Boolean(p.permission?.canPublish),
          isHost: role === 'ADMIN' || role === 'TEACHER',
          handRaised: false,
          micOn: p.tracks?.some((t) => String(t.type) === 'AUDIO' && !t.muted) ?? false,
          camOn: p.tracks?.some((t) => String(t.type) === 'VIDEO' && !t.muted) ?? false,
        };
      });
    } catch {
      return [];
    }
  }

  async listRoomParticipants(lectureId: string, requester: AuthUser): Promise<ManagedParticipant[]> {
    await this.assertHostOrAdmin(lectureId, requester);
    const roomName = this.getRoomName(lectureId);

    if (!this.isConfigured()) {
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

    return this.listLiveKitParticipantsSafe(this.getRoomService(), roomName);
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

    if (!this.isConfigured()) {
      updateWebRtcParticipantPermission(roomName, targetIdentity, allowPublish);
      return {
        lectureId,
        identity: targetIdentity,
        canPublish: allowPublish,
      };
    }

    const roomService = this.getRoomService();
    await roomService.updateParticipant(roomName, targetIdentity, {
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

  async muteAllStudents(lectureId: string, requester: AuthUser) {
    await this.assertHostOrAdmin(lectureId, requester);
    const roomName = this.getRoomName(lectureId);

    if (!this.isConfigured()) {
      const mutedCount = muteAllWebRtcStudents(roomName);
      return { lectureId, mutedCount };
    }

    const roomService = this.getRoomService();
    const participants = await this.listLiveKitParticipantsSafe(roomService, roomName);
    let mutedCount = 0;
    for (const p of participants) {
      if (!p.isHost && p.role === 'STUDENT' && p.canPublish) {
        await roomService
          .updateParticipant(roomName, p.identity, {
            permission: {
              canSubscribe: true,
              canPublishData: true,
              canPublish: false,
            },
          })
          .catch(() => {});
        mutedCount += 1;
      }
    }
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

    if (!this.isConfigured()) {
      kickWebRtcParticipant(roomName, targetIdentity);
      return { lectureId, identity: targetIdentity, removed: true };
    }

    const roomService = this.getRoomService();
    await roomService.removeParticipant(roomName, targetIdentity);
    return { lectureId, identity: targetIdentity, removed: true };
  }

  async endRoom(lectureId: string): Promise<void> {
    const roomName = this.getRoomName(lectureId);
    closeWebRtcRoom(roomName);
    if (!this.isConfigured()) return;
    try {
      const roomService = this.getRoomService();
      await roomService.deleteRoom(roomName);
    } catch {
      // Room may already be closed or never created; ending lecture should still succeed
    }
  }

  async createDiagnosticToken(user: AuthUser) {
    if (user.role !== 'ADMIN') {
      throw new AppError(HTTP_STATUS.FORBIDDEN, 'Only administrators can run LiveKit diagnostics');
    }

    const start = Date.now();
    const userTag = user.id.replace(/[^a-f0-9]/gi, '').slice(0, 8).toLowerCase().padEnd(8, '0');
    const suffix = crypto.randomBytes(4).toString('hex');
    const roomName = `${DIAG_ROOM_PREFIX}${userTag}-${suffix}`;
    const identity = `diag:${user.id}`;
    const displayName = await this.getDisplayName(user);

    if (!this.isConfigured()) {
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

    const tokenBuilder = new AccessToken(env.livekitApiKey, env.livekitApiSecret, {
      identity,
      name: `${displayName} (Diagnostic)`,
      ttl: '10m',
      metadata: JSON.stringify({ role: 'ADMIN', diagnostic: true }),
    });

    tokenBuilder.addGrant({
      roomJoin: true,
      room: roomName,
      canSubscribe: true,
      canPublishData: true,
      canPublish: true,
      roomAdmin: true,
    });

    const token = await tokenBuilder.toJwt();
    const tokenMintMs = Date.now() - start;

    return {
      mode: 'livekit' as const,
      token,
      serverUrl: env.livekitUrl,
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
    if (!this.isConfigured()) {
      return { cleaned: true };
    }
    try {
      const roomService = this.getRoomService();
      await roomService.deleteRoom(roomName);
      return { cleaned: true };
    } catch {
      return { cleaned: false };
    }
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
    if (!student) {
      return false;
    }

    const lecture = await prisma.lecture.findUnique({
      where: { id: lectureId },
      select: { id: true, batchId: true, startedAt: true },
    });
    if (!lecture) {
      return false;
    }

    const enrolled = await prisma.batchStudent.findFirst({
      where: { batchId: lecture.batchId, studentId: student.id, status: 'ACTIVE' },
      select: { id: true },
    });
    if (!enrolled) {
      return false;
    }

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

    const handled = await this.recordParticipantAttendance(
      lectureId,
      userId,
      eventName === 'participant_joined' ? 'join' : 'leave'
    );
    return { handled, event: eventName };
  }
}

export const livekitService = new LiveKitService();
