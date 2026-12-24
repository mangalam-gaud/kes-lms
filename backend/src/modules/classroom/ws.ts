import http from 'http';
import jwt from 'jsonwebtoken';
import { WebSocketServer, WebSocket } from 'ws';
import { env } from '../../config/env';
import { logger } from '../../utils/logger';
import { classroomService } from './service';

interface ClassroomWsTokenPayload {
  type: 'classroom-webrtc' | 'classroom-diag';
  roomName: string;
  lectureId?: string;
  userId: string;
  identity: string;
  displayName: string;
  role: string;
  canPublish: boolean;
  isHost: boolean;
  diagnostic?: boolean;
}

export interface RoomPeerInfo {
  identity: string;
  userId: string;
  name: string;
  role: string;
  canPublish: boolean;
  isHost: boolean;
  handRaised: boolean;
  micOn: boolean;
  camOn: boolean;
  screenOn: boolean;
}

interface ConnectedPeer extends RoomPeerInfo {
  ws: WebSocket;
  roomName: string;
  lectureId?: string;
  diagnostic: boolean;
  isAlive: boolean;
}

const rooms = new Map<string, Map<string, ConnectedPeer>>();

function serializePeer(peer: ConnectedPeer): RoomPeerInfo {
  return {
    identity: peer.identity,
    userId: peer.userId,
    name: peer.name,
    role: peer.role,
    canPublish: peer.canPublish,
    isHost: peer.isHost,
    handRaised: peer.handRaised,
    micOn: peer.micOn,
    camOn: peer.camOn,
    screenOn: peer.screenOn,
  };
}

function sendJson(ws: WebSocket, payload: Record<string, unknown>): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastToRoom(
  roomName: string,
  payload: Record<string, unknown>,
  excludeIdentity?: string
): void {
  const room = rooms.get(roomName);
  if (!room) return;
  const serialized = JSON.stringify(payload);
  for (const [identity, peer] of room.entries()) {
    if (excludeIdentity && identity === excludeIdentity) continue;
    if (peer.ws.readyState === WebSocket.OPEN) {
      peer.ws.send(serialized);
    }
  }
}

export function updateWebRtcParticipantPermission(
  roomName: string,
  targetIdentity: string,
  allowPublish: boolean
): boolean {
  const room = rooms.get(roomName);
  if (!room) return false;
  const target = room.get(targetIdentity);
  if (!target) return false;

  target.canPublish = allowPublish;
  if (!allowPublish) {
    target.micOn = false;
    target.camOn = false;
    target.screenOn = false;
  } else {
    target.handRaised = false;
  }

  broadcastToRoom(roomName, {
    type: 'peer:permission',
    identity: targetIdentity,
    canPublish: target.canPublish,
    peer: serializePeer(target),
  });
  return true;
}

export function closeWebRtcRoom(roomName: string): void {
  const room = rooms.get(roomName);
  if (!room) return;
  for (const peer of room.values()) {
    sendJson(peer.ws, { type: 'room:ended' });
    try {
      peer.ws.close(1000, 'Classroom ended');
    } catch {
      // Ignore close errors
    }
  }
  rooms.delete(roomName);
}

export function listWebRtcRoomPeers(roomName: string): RoomPeerInfo[] {
  const room = rooms.get(roomName);
  if (!room) return [];
  return Array.from(room.values()).map(serializePeer);
}

export function listWebRtcRooms(): Array<{
  roomName: string;
  participantCount: number;
  peers: RoomPeerInfo[];
}> {
  const active: Array<{ roomName: string; participantCount: number; peers: RoomPeerInfo[] }> = [];
  for (const [roomName, room] of rooms.entries()) {
    if (roomName.startsWith('kes-diag-')) continue;
    const peers = Array.from(room.values()).map(serializePeer);
    active.push({
      roomName,
      participantCount: peers.length,
      peers,
    });
  }
  return active;
}

export function kickWebRtcParticipant(roomName: string, targetIdentity: string): boolean {
  const room = rooms.get(roomName);
  if (!room) return false;
  const target = room.get(targetIdentity);
  if (!target) return false;
  sendJson(target.ws, { type: 'peer:kicked' });
  try {
    target.ws.close(4001, 'Removed by host');
  } catch {
    // Ignore close errors
  }
  room.delete(targetIdentity);
  broadcastToRoom(roomName, {
    type: 'peer:left',
    identity: targetIdentity,
  });
  return true;
}

export function muteAllWebRtcStudents(roomName: string): number {
  const room = rooms.get(roomName);
  if (!room) return 0;
  let updated = 0;
  for (const peer of room.values()) {
    if (!peer.isHost && peer.role === 'STUDENT' && peer.canPublish) {
      peer.canPublish = false;
      peer.micOn = false;
      peer.camOn = false;
      peer.screenOn = false;
      updated += 1;
      broadcastToRoom(roomName, {
        type: 'peer:permission',
        identity: peer.identity,
        canPublish: false,
        peer: serializePeer(peer),
      });
    }
  }
  return updated;
}

export function setupClassroomWebSocket(server: http.Server): void {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 256 * 1024 });
  const wsPath = `${env.apiPrefix}/classroom/ws`;

  server.on('upgrade', (request, socket, head) => {
    try {
      const parsedUrl = new URL(request.url || '/', 'http://127.0.0.1');
      if (parsedUrl.pathname !== wsPath) {
        return;
      }

      const protocolHeader = request.headers['sec-websocket-protocol'];
      const protocolList = typeof protocolHeader === 'string'
        ? protocolHeader.split(',').map((p) => p.trim())
        : [];
      const authProto = protocolList.find((p) => p.startsWith('kes-auth.'));
      const token = authProto ? authProto.slice('kes-auth.'.length) : parsedUrl.searchParams.get('token');
      if (!token) {
        socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
        socket.destroy();
        return;
      }

      const decoded = jwt.verify(token, env.jwtAccessSecret) as ClassroomWsTokenPayload;
      if (
        !decoded ||
        (decoded.type !== 'classroom-webrtc' && decoded.type !== 'classroom-diag') ||
        !decoded.roomName ||
        !decoded.identity ||
        !decoded.userId
      ) {
        socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
        socket.destroy();
        return;
      }

      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, decoded);
      });
    } catch {
      socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
      socket.destroy();
    }
  });

  const heartbeatInterval = setInterval(() => {
    for (const room of rooms.values()) {
      for (const peer of room.values()) {
        if (!peer.isAlive) {
          peer.ws.terminate();
          continue;
        }
        peer.isAlive = false;
        if (peer.ws.readyState === WebSocket.OPEN) {
          peer.ws.ping();
        }
      }
    }
  }, 30000);

  wss.on('close', () => {
    clearInterval(heartbeatInterval);
  });

  wss.on('connection', (ws: WebSocket, auth: ClassroomWsTokenPayload) => {
    const roomName = auth.roomName;
    let room = rooms.get(roomName);
    if (!room) {
      room = new Map<string, ConnectedPeer>();
      rooms.set(roomName, room);
    }

    // Replace stale duplicate session for the same identity idempotently
    const existing = room.get(auth.identity);
    if (existing) {
      try {
        existing.ws.close(4000, 'Replaced by new connection');
      } catch {
        // Ignore close errors
      }
      room.delete(auth.identity);
    }

    const peer: ConnectedPeer = {
      ws,
      roomName,
      lectureId: auth.lectureId,
      diagnostic: Boolean(auth.diagnostic || auth.type === 'classroom-diag'),
      identity: auth.identity,
      userId: auth.userId,
      name: auth.displayName || auth.role,
      role: auth.role,
      canPublish: Boolean(auth.canPublish),
      isHost: Boolean(auth.isHost),
      handRaised: false,
      micOn: false,
      camOn: false,
      screenOn: false,
      isAlive: true,
    };

    room.set(peer.identity, peer);

    // Send initial authoritative room snapshot to joining peer
    sendJson(ws, {
      type: 'room:state',
      selfIdentity: peer.identity,
      peers: Array.from(room.values()).map(serializePeer),
    });

    // Notify existing room participants
    broadcastToRoom(
      roomName,
      {
        type: 'peer:joined',
        peer: serializePeer(peer),
      },
      peer.identity
    );

    // Record student attendance join if not diagnostic
    if (!peer.diagnostic && peer.lectureId && peer.role === 'STUDENT') {
      classroomService.recordParticipantAttendance(peer.lectureId, peer.userId, 'join').catch((err) => {
        logger.warn('Failed to record WebRTC student join attendance', { err });
      });
    }

    ws.on('pong', () => {
      peer.isAlive = true;
    });

    ws.on('message', (raw) => {
      try {
        const text = typeof raw === 'string' ? raw : raw.toString('utf8');
        const msg = JSON.parse(text) as Record<string, unknown>;
        const msgType = typeof msg.type === 'string' ? msg.type : '';

        if (msgType === 'ping') {
          sendJson(ws, {
            type: 'pong',
            ts: typeof msg.ts === 'number' ? msg.ts : Date.now(),
          });
          return;
        }

        if (msgType === 'diag:echo') {
          sendJson(ws, {
            type: 'diag:echo',
            from: peer.identity,
            payload: msg.payload ?? null,
          });
          return;
        }

        if (msgType === 'rtc:offer' || msgType === 'rtc:answer' || msgType === 'rtc:ice') {
          const targetId = typeof msg.to === 'string' ? msg.to : '';
          const currentRoom = rooms.get(roomName);
          const target = currentRoom?.get(targetId);
          if (!target) return;

          sendJson(target.ws, {
            type: msgType,
            from: peer.identity,
            data: msg.data ?? null,
          });
          return;
        }

        if (msgType === 'media:state') {
          peer.micOn = peer.canPublish ? Boolean(msg.micOn) : false;
          peer.camOn = peer.canPublish ? Boolean(msg.camOn) : false;
          peer.screenOn = peer.canPublish ? Boolean(msg.screenOn) : false;
          broadcastToRoom(roomName, {
            type: 'peer:updated',
            peer: serializePeer(peer),
          });
          return;
        }

        if (msgType === 'hand:raise') {
          peer.handRaised = Boolean(msg.raised);
          broadcastToRoom(roomName, {
            type: 'peer:updated',
            peer: serializePeer(peer),
          });
          return;
        }

        if (msgType === 'chat:send') {
          const rawText = typeof msg.text === 'string' ? msg.text.trim() : '';
          if (!rawText) return;
          const safeText = rawText.slice(0, 500);
          broadcastToRoom(roomName, {
            type: 'chat:message',
            message: {
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
              senderIdentity: peer.identity,
              senderName: peer.name,
              senderRole: peer.role,
              text: safeText,
              sentAt: new Date().toISOString(),
            },
          });
          return;
        }
      } catch {
        // Ignore malformed websocket frames
      }
    });

    ws.on('close', () => {
      const currentRoom = rooms.get(roomName);
      if (currentRoom?.get(peer.identity) === peer) {
        currentRoom.delete(peer.identity);
        if (currentRoom.size === 0) {
          rooms.delete(roomName);
        } else {
          broadcastToRoom(roomName, {
            type: 'peer:left',
            identity: peer.identity,
          });
        }
      }

      if (!peer.diagnostic && peer.lectureId && peer.role === 'STUDENT') {
        classroomService.recordParticipantAttendance(peer.lectureId, peer.userId, 'leave').catch((err) => {
          logger.warn('Failed to record WebRTC student leave attendance', { err });
        });
      }
    });
  });
}
