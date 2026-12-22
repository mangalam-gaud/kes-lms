import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Copy,
  Hand,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  MonitorUp,
  Send,
  Square,
  Users,
  UserX,
  Video,
  VideoOff,
  VolumeX,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { cn } from '@/lib/utils';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

const ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];

export interface JoinLecture {
  id: string;
  title: string;
  status: string;
  joinCode?: string | null;
  startedAt?: string | null;
  subject: { name: string; code: string };
  batch: { name: string };
  teacher: { firstName: string; lastName: string };
}

export interface WebRtcSessionPayload {
  mode: 'webrtc';
  token: string;
  wsPath: string;
  roomName: string;
  identity: string;
  displayName: string;
  role: string;
  canPublish: boolean;
  isHost: boolean;
  lecture: JoinLecture;
}

interface RoomPeerInfo {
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

interface ChatMessage {
  id: string;
  senderIdentity: string;
  senderName: string;
  senderRole: string;
  text: string;
  sentAt: string;
}

interface PeerConnectionEntry {
  pc: RTCPeerConnection;
  makingOffer: boolean;
  ignoreOffer: boolean;
  pendingIce: RTCIceCandidateInit[];
}

function getCsrfHeaders(): Record<string, string> {
  const match = document.cookie.match(/(?:^|;\s*)csrf-token=([^;]*)/);
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (match && match[1]) {
    headers['X-CSRF-Token'] = decodeURIComponent(match[1]);
  }
  return headers;
}

function MediaStreamTile({
  stream,
  muted,
  name,
  role,
  isSelf,
  isHost,
  micOn,
  camOn,
  screenOn,
  handRaised,
  large,
}: {
  stream: MediaStream | null;
  muted: boolean;
  name: string;
  role: string;
  isSelf?: boolean;
  isHost: boolean;
  micOn: boolean;
  camOn: boolean;
  screenOn: boolean;
  handRaised: boolean;
  large?: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hasVideo = Boolean(stream && stream.getVideoTracks().some((t) => t.readyState === 'live' && t.enabled));

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (stream) {
      el.srcObject = stream;
      el.play().catch(() => {});
    } else {
      el.srcObject = null;
    }
  }, [stream, camOn, screenOn]);

  return (
    <div
      className={cn(
        'relative flex flex-col items-center justify-center overflow-hidden rounded-sm border border-surface-800 bg-surface-950',
        large ? 'min-h-[300px] flex-1' : 'aspect-video min-h-[160px]'
      )}
    >
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={muted}
        className={cn(
          'h-full w-full bg-surface-0',
          screenOn ? 'object-contain' : 'object-cover',
          !hasVideo && 'hidden'
        )}
      />

      {!hasVideo && (
        <div className="flex flex-col items-center gap-2.5 p-4 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-sm border border-surface-800 bg-surface-900 font-display text-lg font-semibold text-linen-100">
            {name
              .split(/\s+/)
              .slice(0, 2)
              .map((w) => w.charAt(0).toUpperCase())
              .join('') || '?'}
          </div>
          <div className="space-y-0.5">
            <p className="text-sm font-medium text-linen-100">
              {name} {isSelf ? '(You)' : ''}
            </p>
            <p className="text-xs text-surface-400">
              {micOn ? 'Audio active · camera off' : isHost ? 'Host · camera off' : role.toLowerCase()}
            </p>
          </div>
        </div>
      )}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 border-t border-surface-800/80 bg-surface-0/85 px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-xs font-medium text-linen-50">
            {name} {isSelf ? '(You)' : ''}
          </span>
          {isHost && (
            <span className="rounded-sm border border-brass-400/35 bg-pine-900 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-linen-100">
              Host
            </span>
          )}
          {screenOn && (
            <span className="rounded-sm border border-linen-100/20 bg-surface-900 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-linen-100">
              Screen
            </span>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {handRaised && <Hand className="h-3.5 w-3.5 text-brass-400" />}
          {micOn ? (
            <Mic className="h-3.5 w-3.5 text-pine-300" />
          ) : (
            <MicOff className="h-3.5 w-3.5 text-surface-400" />
          )}
        </div>
      </div>
    </div>
  );
}

interface WebRtcClassroomProps {
  session: WebRtcSessionPayload;
  backPath: string;
  onEndClass: () => Promise<void>;
  ending: boolean;
  onRejoin: () => void;
}

export default function WebRtcClassroom({
  session,
  backPath,
  onEndClass,
  ending,
  onRejoin,
}: WebRtcClassroomProps) {
  const navigate = useNavigate();

  const [wsStatus, setWsStatus] = useState<'connecting' | 'connected' | 'disconnected' | 'ended' | 'kicked'>('connecting');
  const [peers, setPeers] = useState<RoomPeerInfo[]>([]);
  const [canPublish, setCanPublish] = useState(session.canPublish);
  const [micOn, setMicOn] = useState(false);
  const [camOn, setCamOn] = useState(false);
  const [screenOn, setScreenOn] = useState(false);
  const [videoPreset, setVideoPreset] = useState<'360p' | '720p'>('360p');
  const [handRaised, setHandRaised] = useState(false);

  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<Record<string, MediaStream>>({});

  const [panelTab, setPanelTab] = useState<'closed' | 'participants' | 'chat'>('closed');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [copied, setCopied] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const peerConnsRef = useRef<Map<string, PeerConnectionEntry>>(new Map());
  const localStreamRef = useRef<MediaStream | null>(null);
  const audioTrackRef = useRef<MediaStreamTrack | null>(null);
  const videoTrackRef = useRef<MediaStreamTrack | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const mediaStateRef = useRef({ micOn: false, camOn: false, screenOn: false });

  useEffect(() => {
    mediaStateRef.current = { micOn, camOn, screenOn };
  }, [micOn, camOn, screenOn]);

  const sendWs = useCallback((payload: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }, []);

  const syncLocalMediaToPeers = useCallback(() => {
    const combined = new MediaStream();
    if (audioTrackRef.current && audioTrackRef.current.readyState === 'live') {
      combined.addTrack(audioTrackRef.current);
    }
    const screenVideo = screenStreamRef.current?.getVideoTracks()[0];
    if (screenVideo && screenVideo.readyState === 'live') {
      combined.addTrack(screenVideo);
    } else if (videoTrackRef.current && videoTrackRef.current.readyState === 'live') {
      combined.addTrack(videoTrackRef.current);
    }

    localStreamRef.current = combined.getTracks().length > 0 ? combined : null;
    setLocalStream(localStreamRef.current);

    for (const entry of peerConnsRef.current.values()) {
      const pc = entry.pc;
      const senders = pc.getSenders();

      const targetAudio = audioTrackRef.current?.readyState === 'live' ? audioTrackRef.current : null;
      const targetVideo =
        (screenStreamRef.current?.getVideoTracks()[0]?.readyState === 'live'
          ? screenStreamRef.current?.getVideoTracks()[0]
          : null) ||
        (videoTrackRef.current?.readyState === 'live' ? videoTrackRef.current : null);

      const audioSender = senders.find((s) => s.track?.kind === 'audio');
      if (audioSender) {
        void audioSender.replaceTrack(targetAudio);
      } else if (targetAudio) {
        pc.addTrack(targetAudio, combined);
      }

      const videoSender = senders.find((s) => s.track?.kind === 'video');
      if (videoSender) {
        void videoSender.replaceTrack(targetVideo);
      } else if (targetVideo) {
        pc.addTrack(targetVideo, combined);
      }
    }
  }, []);

  const stopAllLocalMedia = useCallback(() => {
    if (audioTrackRef.current) {
      audioTrackRef.current.stop();
      audioTrackRef.current = null;
    }
    if (videoTrackRef.current) {
      videoTrackRef.current.stop();
      videoTrackRef.current = null;
    }
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
    }
    setMicOn(false);
    setCamOn(false);
    setScreenOn(false);
    syncLocalMediaToPeers();
    sendWs({ type: 'media:state', micOn: false, camOn: false, screenOn: false });
  }, [sendWs, syncLocalMediaToPeers]);

  const closePeerConnection = useCallback((remoteIdentity: string) => {
    const entry = peerConnsRef.current.get(remoteIdentity);
    if (entry) {
      entry.pc.close();
      peerConnsRef.current.delete(remoteIdentity);
    }
    setRemoteStreams((prev) => {
      if (!prev[remoteIdentity]) return prev;
      const next = { ...prev };
      delete next[remoteIdentity];
      return next;
    });
  }, []);

  const ensurePeerConnection = useCallback(
    (remoteIdentity: string): PeerConnectionEntry => {
      const existing = peerConnsRef.current.get(remoteIdentity);
      if (existing) return existing;

      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      const entry: PeerConnectionEntry = {
        pc,
        makingOffer: false,
        ignoreOffer: false,
        pendingIce: [],
      };
      peerConnsRef.current.set(remoteIdentity, entry);

      // Attach any existing local tracks
      const streamForTracks = localStreamRef.current || new MediaStream();
      if (audioTrackRef.current && audioTrackRef.current.readyState === 'live') {
        pc.addTrack(audioTrackRef.current, streamForTracks);
      }
      const activeVideo =
        screenStreamRef.current?.getVideoTracks()[0] || videoTrackRef.current;
      if (activeVideo && activeVideo.readyState === 'live') {
        pc.addTrack(activeVideo, streamForTracks);
      }

      // Ensure receivers exist so host->student or student->host offers always carry m-lines
      pc.addTransceiver('audio', { direction: 'sendrecv' });
      pc.addTransceiver('video', { direction: 'sendrecv' });

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          sendWs({
            type: 'rtc:ice',
            to: remoteIdentity,
            data: event.candidate.toJSON(),
          });
        }
      };

      pc.ontrack = (event) => {
        const stream = event.streams[0] || new MediaStream([event.track]);
        setRemoteStreams((prev) => ({
          ...prev,
          [remoteIdentity]: stream,
        }));
      };

      pc.onnegotiationneeded = async () => {
        try {
          entry.makingOffer = true;
          await pc.setLocalDescription();
          if (pc.localDescription) {
            sendWs({
              type: 'rtc:offer',
              to: remoteIdentity,
              data: pc.localDescription.toJSON(),
            });
          }
        } catch {
          // Ignore transient negotiation interruption
        } finally {
          entry.makingOffer = false;
        }
      };

      return entry;
    },
    [sendWs]
  );

  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}${session.wsPath}?token=${encodeURIComponent(
      session.token
    )}`;

    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;
    setWsStatus('connecting');

    ws.onopen = () => {
      setWsStatus('connected');
    };

    ws.onmessage = async (event) => {
      try {
        const msg = JSON.parse(event.data as string) as Record<string, unknown>;
        const msgType = typeof msg.type === 'string' ? msg.type : '';

        if (msgType === 'room:state') {
          const list = Array.isArray(msg.peers) ? (msg.peers as RoomPeerInfo[]) : [];
          setPeers(list);
          for (const p of list) {
            if (p.identity !== session.identity) {
              ensurePeerConnection(p.identity);
            }
          }
          return;
        }

        if (msgType === 'peer:joined') {
          const peer = msg.peer as RoomPeerInfo | undefined;
          if (!peer) return;
          setPeers((prev) => {
            const exists = prev.some((p) => p.identity === peer.identity);
            return exists
              ? prev.map((p) => (p.identity === peer.identity ? peer : p))
              : [...prev, peer];
          });
          if (peer.identity !== session.identity) {
            ensurePeerConnection(peer.identity);
          }
          return;
        }

        if (msgType === 'peer:updated') {
          const peer = msg.peer as RoomPeerInfo | undefined;
          if (!peer) return;
          setPeers((prev) => prev.map((p) => (p.identity === peer.identity ? peer : p)));
          return;
        }

        if (msgType === 'peer:left') {
          const identity = typeof msg.identity === 'string' ? msg.identity : '';
          if (!identity) return;
          setPeers((prev) => prev.filter((p) => p.identity !== identity));
          closePeerConnection(identity);
          return;
        }

        if (msgType === 'peer:permission') {
          const identity = typeof msg.identity === 'string' ? msg.identity : '';
          const allow = Boolean(msg.canPublish);
          const updatedPeer = msg.peer as RoomPeerInfo | undefined;
          if (updatedPeer) {
            setPeers((prev) => prev.map((p) => (p.identity === identity ? updatedPeer : p)));
          }
          if (identity === session.identity) {
            setCanPublish(allow);
            if (allow) {
              toast.success('Host enabled your microphone and camera access');
            } else {
              toast('Host muted your speaker access');
              stopAllLocalMedia();
            }
          }
          return;
        }

        if (msgType === 'chat:message') {
          const chat = msg.message as ChatMessage | undefined;
          if (!chat) return;
          setMessages((prev) => (prev.some((m) => m.id === chat.id) ? prev : [...prev.slice(-99), chat]));
          return;
        }

        if (msgType === 'room:ended') {
          setWsStatus('ended');
          stopAllLocalMedia();
          return;
        }

        if (msgType === 'peer:kicked') {
          setWsStatus('kicked');
          stopAllLocalMedia();
          return;
        }

        if (msgType === 'rtc:offer') {
          const from = typeof msg.from === 'string' ? msg.from : '';
          const desc = msg.data as RTCSessionDescriptionInit | undefined;
          if (!from || !desc) return;
          const entry = ensurePeerConnection(from);
          const polite = session.identity < from;
          const offerCollision = entry.makingOffer || entry.pc.signalingState !== 'stable';
          entry.ignoreOffer = !polite && offerCollision;
          if (entry.ignoreOffer) return;

          await entry.pc.setRemoteDescription(desc);
          while (entry.pendingIce.length > 0) {
            const candidate = entry.pendingIce.shift();
            if (candidate) await entry.pc.addIceCandidate(candidate).catch(() => {});
          }
          await entry.pc.setLocalDescription();
          if (entry.pc.localDescription) {
            sendWs({
              type: 'rtc:answer',
              to: from,
              data: entry.pc.localDescription.toJSON(),
            });
          }
          return;
        }

        if (msgType === 'rtc:answer') {
          const from = typeof msg.from === 'string' ? msg.from : '';
          const desc = msg.data as RTCSessionDescriptionInit | undefined;
          if (!from || !desc) return;
          const entry = peerConnsRef.current.get(from);
          if (!entry) return;
          await entry.pc.setRemoteDescription(desc);
          while (entry.pendingIce.length > 0) {
            const candidate = entry.pendingIce.shift();
            if (candidate) await entry.pc.addIceCandidate(candidate).catch(() => {});
          }
          return;
        }

        if (msgType === 'rtc:ice') {
          const from = typeof msg.from === 'string' ? msg.from : '';
          const candidate = msg.data as RTCIceCandidateInit | undefined;
          if (!from || !candidate) return;
          const entry = ensurePeerConnection(from);
          if (entry.pc.remoteDescription) {
            await entry.pc.addIceCandidate(candidate).catch(() => {});
          } else {
            entry.pendingIce.push(candidate);
          }
        }
      } catch {
        // Ignore malformed websocket packets
      }
    };

    ws.onclose = () => {
      setWsStatus((prev) => (prev === 'ended' || prev === 'kicked' ? prev : 'disconnected'));
    };

    const pingIv = setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'ping', ts: Date.now() }));
      }
    }, 20000);

    const peerConnsMap = peerConnsRef.current;
    return () => {
      clearInterval(pingIv);
      ws.close();
      wsRef.current = null;
      for (const entry of peerConnsMap.values()) {
        entry.pc.close();
      }
      peerConnsMap.clear();
      if (audioTrackRef.current) audioTrackRef.current.stop();
      if (videoTrackRef.current) videoTrackRef.current.stop();
      if (screenStreamRef.current) screenStreamRef.current.getTracks().forEach((t) => t.stop());
    };
  }, [
    session.identity,
    session.token,
    session.wsPath,
    ensurePeerConnection,
    closePeerConnection,
    sendWs,
    stopAllLocalMedia,
  ]);

  async function toggleMic() {
    if (!canPublish) {
      toast.error('Raise your hand and ask the host to enable your microphone');
      return;
    }
    if (micOn) {
      audioTrackRef.current?.stop();
      audioTrackRef.current = null;
      setMicOn(false);
      syncLocalMediaToPeers();
      sendWs({ type: 'media:state', ...mediaStateRef.current, micOn: false });
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const track = stream.getAudioTracks()[0];
      if (!track) throw new Error('Microphone unavailable');
      audioTrackRef.current = track;
      setMicOn(true);
      syncLocalMediaToPeers();
      sendWs({ type: 'media:state', ...mediaStateRef.current, micOn: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not access microphone');
    }
  }

  async function toggleCam() {
    if (!canPublish) {
      toast.error('Ask the host to enable your speaker & camera access');
      return;
    }
    if (camOn) {
      videoTrackRef.current?.stop();
      videoTrackRef.current = null;
      setCamOn(false);
      syncLocalMediaToPeers();
      sendWs({ type: 'media:state', ...mediaStateRef.current, camOn: false });
      return;
    }
    try {
      const constraints =
        videoPreset === '720p'
          ? { width: 1280, height: 720, frameRate: 24 }
          : { width: 640, height: 360, frameRate: 20 };
      const stream = await navigator.mediaDevices.getUserMedia({ video: constraints });
      const track = stream.getVideoTracks()[0];
      if (!track) throw new Error('Camera unavailable');
      videoTrackRef.current = track;
      setCamOn(true);
      syncLocalMediaToPeers();
      sendWs({ type: 'media:state', ...mediaStateRef.current, camOn: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not access camera');
    }
  }

  async function toggleScreenShare() {
    if (!canPublish) return;
    if (screenOn) {
      screenStreamRef.current?.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
      setScreenOn(false);
      syncLocalMediaToPeers();
      sendWs({ type: 'media:state', ...mediaStateRef.current, screenOn: false });
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const track = stream.getVideoTracks()[0];
      if (!track) return;
      track.onended = () => {
        screenStreamRef.current = null;
        setScreenOn(false);
        syncLocalMediaToPeers();
        sendWs({ type: 'media:state', ...mediaStateRef.current, screenOn: false });
      };
      screenStreamRef.current = stream;
      setScreenOn(true);
      syncLocalMediaToPeers();
      sendWs({ type: 'media:state', ...mediaStateRef.current, screenOn: true });
    } catch {
      // User dismissed screen picker
    }
  }

  function toggleHandRaise() {
    const next = !handRaised;
    setHandRaised(next);
    sendWs({ type: 'hand:raise', raised: next });
    if (next) toast.success('Hand raised — host notified');
  }

  async function toggleSpeakerPermission(identity: string, allowPublish: boolean, name: string) {
    setUpdatingId(identity);
    try {
      const res = await fetch(
        `${API_BASE}/livekit/lectures/${encodeURIComponent(session.lecture.id)}/participants/${encodeURIComponent(identity)}/permission`,
        {
          method: 'POST',
          credentials: 'include',
          headers: getCsrfHeaders(),
          body: JSON.stringify({ allowPublish }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || data.error || 'Permission update failed');
      toast.success(allowPublish ? `${name} can now speak` : `Muted speaker access for ${name}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update permission');
    } finally {
      setUpdatingId(null);
    }
  }

  async function muteAllStudents() {
    setUpdatingId('__all__');
    try {
      const res = await fetch(
        `${API_BASE}/livekit/lectures/${encodeURIComponent(session.lecture.id)}/mute-all`,
        {
          method: 'POST',
          credentials: 'include',
          headers: getCsrfHeaders(),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || data.error || 'Could not mute students');
      toast.success('All student speakers muted');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not mute students');
    } finally {
      setUpdatingId(null);
    }
  }

  async function removeParticipant(identity: string, name: string) {
    setUpdatingId(identity);
    try {
      const res = await fetch(
        `${API_BASE}/livekit/lectures/${encodeURIComponent(session.lecture.id)}/participants/${encodeURIComponent(identity)}/kick`,
        {
          method: 'POST',
          credentials: 'include',
          headers: getCsrfHeaders(),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || data.error || 'Could not remove participant');
      toast.success(`Removed ${name} from classroom`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not remove participant');
    } finally {
      setUpdatingId(null);
    }
  }

  function handleSendChat(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed) return;
    sendWs({ type: 'chat:send', text: trimmed });
    setChatInput('');
  }

  async function copyJoinCode() {
    if (!session.lecture.joinCode) return;
    try {
      await navigator.clipboard.writeText(session.lecture.joinCode);
      setCopied(true);
      toast.success('Join code copied');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Could not copy join code');
    }
  }

  if (wsStatus === 'ended' || wsStatus === 'kicked') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface-0 p-4 text-linen-100">
        <Card className="w-full max-w-md border-surface-800 bg-surface-950 text-linen-100">
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-lg text-linen-50">
              {wsStatus === 'kicked' ? 'Removed from classroom' : 'Classroom session ended'}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-surface-400">
            <p>
              {wsStatus === 'kicked'
                ? 'You were disconnected from this live session by the host.'
                : `${session.lecture.title} has been closed by the host.`}
            </p>
            <Button type="button" size="sm" onClick={() => navigate(backPath)}>
              <ArrowLeft className="mr-1.5 h-4 w-4" /> Back to Live Classes
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const raisedCount = peers.filter((p) => p.handRaised).length;
  const hostPeer = peers.find((p) => p.isHost) || peers[0];
  const spotlightPeer =
    peers.find((p) => p.screenOn) ||
    hostPeer || {
      identity: session.identity,
      userId: session.identity,
      name: `${session.lecture.teacher.firstName} ${session.lecture.teacher.lastName}`.trim() || session.displayName,
      role: 'TEACHER',
      canPublish: true,
      isHost: true,
      handRaised: false,
      micOn: session.isHost ? micOn : false,
      camOn: session.isHost ? camOn : false,
      screenOn: session.isHost ? screenOn : false,
    };
  const sidePeers = peers.filter((p) => p.identity !== spotlightPeer.identity);

  return (
    <div className="flex h-screen min-h-0 flex-col bg-surface-0 text-linen-100">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-surface-800 bg-surface-950 px-3 py-2.5 sm:px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => navigate(backPath)}
            className="h-8 shrink-0 px-2 text-surface-400 hover:bg-surface-900 hover:text-linen-50"
          >
            <ArrowLeft className="h-4 w-4 sm:mr-1" />
            <span className="hidden sm:inline">Back</span>
          </Button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate font-display text-sm font-semibold text-linen-50 sm:text-base">
                {session.lecture.title}
              </h1>
              <Badge variant="destructive" className="shrink-0">
                Live
              </Badge>
              <span className="hidden font-mono text-[11px] text-surface-400 sm:inline">
                WebRTC
              </span>
            </div>
            <p className="truncate text-xs text-surface-400">
              {session.lecture.subject.name} ({session.lecture.subject.code}) · {session.lecture.batch.name}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {session.lecture.joinCode && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={copyJoinCode}
              className="hidden h-8 border-surface-800 bg-surface-0 px-2.5 font-mono text-xs text-linen-100 hover:bg-surface-900 md:inline-flex"
            >
              {copied ? <Check className="mr-1.5 h-3.5 w-3.5 text-pine-300" /> : <Copy className="mr-1.5 h-3.5 w-3.5" />}
              {session.lecture.joinCode}
            </Button>
          )}

          {!session.isHost && (
            <Button
              type="button"
              size="sm"
              variant={handRaised ? 'default' : 'outline'}
              onClick={toggleHandRaise}
              className={
                handRaised
                  ? 'h-8 border-brass-400 bg-brass-400 text-pine-950 hover:bg-brass-300'
                  : 'h-8 border-surface-800 bg-surface-0 text-linen-100 hover:bg-surface-900'
              }
            >
              <Hand className="h-3.5 w-3.5 sm:mr-1.5" />
              <span className="hidden sm:inline">{handRaised ? 'Lower hand' : 'Raise hand'}</span>
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setPanelTab((t) => (t === 'participants' ? 'closed' : 'participants'))}
            className="relative h-8 border-surface-800 bg-surface-0 px-2.5 text-linen-100 hover:bg-surface-900"
          >
            <Users className="mr-1.5 h-3.5 w-3.5" />
            <span className="font-mono text-xs tabular-nums">{peers.length}</span>
            {session.isHost && raisedCount > 0 && (
              <span className="ml-1 rounded-sm bg-brass-400 px-1 font-mono text-[10px] font-semibold tabular-nums text-pine-950">
                {raisedCount}
              </span>
            )}
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setPanelTab((t) => (t === 'chat' ? 'closed' : 'chat'))}
            className="h-8 border-surface-800 bg-surface-0 px-2.5 text-linen-100 hover:bg-surface-900"
          >
            <MessageSquare className="h-3.5 w-3.5 sm:mr-1.5" />
            <span className="hidden sm:inline">Chat</span>
          </Button>

          {session.isHost && (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={ending}
              onClick={() => setConfirmEnd(true)}
              className="h-8 px-2.5 text-xs"
            >
              {ending ? <Loader2 className="h-3.5 w-3.5 animate-spin sm:mr-1.5" /> : <Square className="h-3.5 w-3.5 sm:mr-1.5" />}
              <span className="hidden sm:inline">End class</span>
            </Button>
          )}
        </div>
      </header>

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <main className="flex min-w-0 flex-1 flex-col gap-3 overflow-y-auto p-4">
          {wsStatus === 'disconnected' && (
            <div className="flex items-center justify-between gap-3 rounded-sm border border-brass-400/40 bg-brass-400/10 px-4 py-2 text-xs text-brass-200">
              <span>Classroom connection interrupted. Reconnect to resume audio/video.</span>
              <Button type="button" size="sm" variant="outline" onClick={onRejoin}>
                Reconnect
              </Button>
            </div>
          )}

          <div className="flex min-h-0 flex-1 flex-col gap-3 lg:flex-row">
            <div className="flex min-h-[280px] min-w-0 flex-1 flex-col">
              <MediaStreamTile
                stream={
                  spotlightPeer.identity === session.identity
                    ? localStream
                    : remoteStreams[spotlightPeer.identity] || null
                }
                muted={spotlightPeer.identity === session.identity}
                name={spotlightPeer.name}
                role={spotlightPeer.role}
                isSelf={spotlightPeer.identity === session.identity}
                isHost={spotlightPeer.isHost}
                micOn={spotlightPeer.identity === session.identity ? micOn : spotlightPeer.micOn}
                camOn={spotlightPeer.identity === session.identity ? camOn : spotlightPeer.camOn}
                screenOn={spotlightPeer.identity === session.identity ? screenOn : spotlightPeer.screenOn}
                handRaised={spotlightPeer.identity === session.identity ? handRaised : spotlightPeer.handRaised}
                large
              />
            </div>

            {sidePeers.length > 0 && (
              <div className="grid gap-3 sm:grid-cols-2 lg:w-72 lg:grid-cols-1 lg:content-start lg:overflow-y-auto">
                {sidePeers.map((p) => (
                  <MediaStreamTile
                    key={p.identity}
                    stream={p.identity === session.identity ? localStream : remoteStreams[p.identity] || null}
                    muted={p.identity === session.identity}
                    name={p.name}
                    role={p.role}
                    isSelf={p.identity === session.identity}
                    isHost={p.isHost}
                    micOn={p.identity === session.identity ? micOn : p.micOn}
                    camOn={p.identity === session.identity ? camOn : p.camOn}
                    screenOn={p.identity === session.identity ? screenOn : p.screenOn}
                    handRaised={p.identity === session.identity ? handRaised : p.handRaised}
                  />
                ))}
              </div>
            )}
          </div>
        </main>

        {panelTab !== 'closed' && (
          <aside className="flex w-full max-w-xs shrink-0 flex-col border-l border-surface-800 bg-surface-950">
            <div className="flex items-center justify-between border-b border-surface-800 px-4 py-3">
              <h2 className="font-display text-sm font-semibold text-linen-50">
                {panelTab === 'participants' ? `Participants (${peers.length})` : 'Classroom chat'}
              </h2>
              <div className="flex items-center gap-1">
                {panelTab === 'participants' && session.isHost && peers.length > 1 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={updatingId === '__all__'}
                    onClick={() => void muteAllStudents()}
                    className="h-7 border-surface-800 bg-surface-0 px-2 text-[11px] text-linen-100 hover:bg-surface-900"
                  >
                    <VolumeX className="mr-1 h-3 w-3" />
                    Mute all
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setPanelTab('closed')}
                  className="h-7 w-7 p-0 text-surface-400 hover:bg-surface-900 hover:text-linen-50"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {panelTab === 'participants' ? (
              <div className="flex-1 space-y-2 overflow-y-auto p-3">
                {peers.map((p) => {
                  const isSelf = p.identity === session.identity;
                  return (
                    <div
                      key={p.identity}
                      className="flex items-center justify-between gap-2 rounded-sm border border-surface-800 bg-surface-0 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-sm font-medium text-linen-50">
                            {p.name} {isSelf ? '(You)' : ''}
                          </span>
                          {p.handRaised && <Hand className="h-3.5 w-3.5 shrink-0 text-brass-400" />}
                        </div>
                        <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-surface-400">{p.role}</p>
                      </div>

                      {session.isHost && !isSelf && p.role === 'STUDENT' && (
                        <div className="flex shrink-0 items-center gap-1">
                          <Button
                            type="button"
                            size="sm"
                            variant={p.canPublish ? 'default' : 'outline'}
                            disabled={updatingId === p.identity}
                            onClick={() => void toggleSpeakerPermission(p.identity, !p.canPublish, p.name)}
                            className="h-7 px-2 text-xs"
                          >
                            {updatingId === p.identity ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : p.canPublish ? (
                              <>
                                <Mic className="mr-1 h-3 w-3" /> Mute
                              </>
                            ) : (
                              <>
                                <MicOff className="mr-1 h-3 w-3" /> Allow
                              </>
                            )}
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            disabled={updatingId === p.identity}
                            onClick={() => void removeParticipant(p.identity, p.name)}
                            title={`Remove ${p.name}`}
                            className="h-7 w-7 p-0 text-surface-400 hover:bg-destructive/20 hover:text-destructive"
                          >
                            <UserX className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex min-h-0 flex-1 flex-col">
                <div className="flex-1 space-y-2.5 overflow-y-auto p-3">
                  {messages.length === 0 ? (
                    <p className="py-8 text-center text-xs text-surface-400">
                      Ask a question or post a note for the class.
                    </p>
                  ) : (
                    messages.map((m) => (
                      <div key={m.id} className="space-y-0.5 rounded-sm border border-surface-800 bg-surface-0 px-3 py-2">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-medium text-brass-300">{m.senderName}</span>
                          <span className="font-mono tabular-nums text-surface-400">
                            {new Date(m.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="break-words text-xs leading-relaxed text-linen-100">{m.text}</p>
                      </div>
                    ))
                  )}
                </div>
                <form onSubmit={handleSendChat} className="flex gap-2 border-t border-surface-800 p-3">
                  <input
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Type a message..."
                    maxLength={500}
                    className="h-9 min-w-0 flex-1 rounded-sm border border-surface-800 bg-surface-0 px-3 text-xs text-linen-50 placeholder:text-surface-400 focus:border-brass-400 focus:outline-none"
                  />
                  <Button type="submit" size="sm" className="h-9 px-3">
                    <Send className="h-3.5 w-3.5" />
                  </Button>
                </form>
              </div>
            )}
          </aside>
        )}
      </div>

      {/* Bottom Controls Dock */}
      <footer className="flex items-center justify-center gap-2.5 border-t border-surface-800 bg-surface-950 px-4 py-3">
        <Button
          type="button"
          size="sm"
          variant={micOn ? 'default' : 'outline'}
          onClick={() => void toggleMic()}
          disabled={!canPublish}
          className={cn(
            'h-9 px-3.5',
            !canPublish && 'opacity-50',
            !micOn && 'border-surface-800 bg-surface-0 text-linen-100 hover:bg-surface-900'
          )}
        >
          {micOn ? <Mic className="mr-1.5 h-4 w-4" /> : <MicOff className="mr-1.5 h-4 w-4" />}
          <span>{micOn ? 'Mute' : 'Mic'}</span>
        </Button>

        <Button
          type="button"
          size="sm"
          variant={camOn ? 'default' : 'outline'}
          onClick={() => void toggleCam()}
          disabled={!canPublish}
          className={cn(
            'h-9 px-3.5',
            !canPublish && 'opacity-50',
            !camOn && 'border-surface-800 bg-surface-0 text-linen-100 hover:bg-surface-900'
          )}
        >
          {camOn ? <Video className="mr-1.5 h-4 w-4" /> : <VideoOff className="mr-1.5 h-4 w-4" />}
          <span>{camOn ? 'Stop video' : 'Camera'}</span>
        </Button>

        {canPublish && (
          <>
            <Button
              type="button"
              size="sm"
              variant={screenOn ? 'default' : 'outline'}
              onClick={() => void toggleScreenShare()}
              className={cn(
                'h-9 px-3.5',
                !screenOn && 'border-surface-800 bg-surface-0 text-linen-100 hover:bg-surface-900'
              )}
            >
              <MonitorUp className="mr-1.5 h-4 w-4" />
              <span>{screenOn ? 'Stop share' : 'Share screen'}</span>
            </Button>
            <button
              type="button"
              onClick={() => setVideoPreset((p) => (p === '360p' ? '720p' : '360p'))}
              title="Toggle classroom video quality"
              className="hidden h-9 items-center rounded-sm border border-surface-800 bg-surface-0 px-2.5 font-mono text-[11px] tabular-nums text-surface-400 transition-colors hover:bg-surface-900 hover:text-linen-50 sm:inline-flex"
            >
              {videoPreset}
            </button>
          </>
        )}

        {!canPublish && (
          <span className="hidden text-xs text-surface-400 sm:inline">
            Listener mode · raise hand to request mic
          </span>
        )}
      </footer>

      {confirmEnd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-0/80 p-4 backdrop-blur-[2px]">
          <Card className="w-full max-w-sm border-surface-800 bg-surface-950 text-linen-100">
            <CardHeader className="pb-2">
              <CardTitle className="font-display text-base text-linen-50">End this live class?</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-surface-400">
                All participants will be disconnected and the lecture will be marked as completed.
              </p>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setConfirmEnd(false)}
                  className="border-surface-800 bg-surface-0 text-linen-100 hover:bg-surface-900"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  disabled={ending}
                  onClick={async () => {
                    setConfirmEnd(false);
                    await onEndClass();
                  }}
                >
                  End class
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
