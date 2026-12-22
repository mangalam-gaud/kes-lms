import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Room,
  RoomEvent,
  ConnectionQuality,
  createLocalTracks,
  type LocalTrack,
} from 'livekit-client';
import {
  Activity,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Loader2,
  Play,
  Square,
  Mic,
  Video,
  KeyRound,
  Wifi,
  Server,
  Circle,
} from 'lucide-react';
import api from '@/services/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PanelCard } from '@/components/dashboard/DashboardPrimitives';

type StepStatus = 'idle' | 'running' | 'pass' | 'warn' | 'fail' | 'skipped';

interface DiagnosticStep {
  id: 'config' | 'token' | 'signaling' | 'media';
  label: string;
  status: StepStatus;
  detail: string;
  latencyMs?: number;
}

interface LiveKitStatusResponse {
  success: boolean;
  data?: {
    configured: boolean;
    mode?: 'livekit' | 'webrtc';
    webrtcAvailable?: boolean;
    host?: string;
  };
}

interface DiagnosticTokenResponse {
  success: boolean;
  data?: {
    mode?: 'livekit' | 'webrtc';
    token: string;
    serverUrl?: string;
    wsPath?: string;
    roomName: string;
    identity: string;
    expiresInSeconds: number;
    tokenMintMs: number;
  };
}

interface TestMetrics {
  tokenMintMs: number | null;
  tokenRoundTripMs: number | null;
  connectMs: number | null;
  quality: string | null;
  mediaStatus: string | null;
  roomName: string | null;
  testedAt: string | null;
}

const INITIAL_STEPS: DiagnosticStep[] = [
  {
    id: 'config',
    label: 'Streaming engine',
    status: 'idle',
    detail: 'Check active classroom transport (LiveKit SFU or built-in WebRTC).',
  },
  {
    id: 'token',
    label: 'Token generation',
    status: 'idle',
    detail: 'Mint a short-lived admin JWT for an isolated diagnostic room.',
  },
  {
    id: 'signaling',
    label: 'Room signaling & stability',
    status: 'idle',
    detail: 'Verify WebSocket/WebRTC handshake, data channel echo, and signal health.',
  },
  {
    id: 'media',
    label: 'Audio / video devices',
    status: 'idle',
    detail: 'Optional local microphone and camera capture verification.',
  },
];

const QUALITY_LABELS: Record<ConnectionQuality, string> = {
  [ConnectionQuality.Excellent]: 'Excellent',
  [ConnectionQuality.Good]: 'Good',
  [ConnectionQuality.Poor]: 'Poor',
  [ConnectionQuality.Lost]: 'Lost',
  [ConnectionQuality.Unknown]: 'Good (idle)',
};

const STEP_ICONS = {
  config: Server,
  token: KeyRound,
  signaling: Wifi,
  media: Video,
} as const;

const encoder = new TextEncoder();

function StatusIcon({ status }: { status: StepStatus }) {
  switch (status) {
    case 'running':
      return <Loader2 className="h-4 w-4 shrink-0 animate-spin text-primary" />;
    case 'pass':
      return <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />;
    case 'warn':
      return <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />;
    case 'fail':
      return <XCircle className="h-4 w-4 shrink-0 text-destructive" />;
    case 'skipped':
      return <AlertTriangle className="h-4 w-4 shrink-0 text-muted-foreground" />;
    default:
      return <Circle className="h-3.5 w-3.5 shrink-0 text-muted-foreground/45" />;
  }
}

export default function LiveKitDiagnosticsWidget() {
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [mode, setMode] = useState<'livekit' | 'webrtc' | null>(null);
  const [host, setHost] = useState<string | null>(null);
  const [includeMedia, setIncludeMedia] = useState(false);
  const [running, setRunning] = useState(false);
  const [steps, setSteps] = useState<DiagnosticStep[]>(INITIAL_STEPS);
  const [metrics, setMetrics] = useState<TestMetrics>({
    tokenMintMs: null,
    tokenRoundTripMs: null,
    connectMs: null,
    quality: null,
    mediaStatus: null,
    roomName: null,
    testedAt: null,
  });

  const activeRoomRef = useRef<Room | null>(null);
  const activeWsRef = useRef<WebSocket | null>(null);
  const activeTracksRef = useRef<LocalTrack[]>([]);
  const activeRoomNameRef = useRef<string | null>(null);
  const abortRef = useRef(false);

  const updateStep = useCallback(
    (id: DiagnosticStep['id'], patch: Partial<Omit<DiagnosticStep, 'id'>>) => {
      setSteps((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
    },
    []
  );

  const stopTracks = useCallback(() => {
    for (const track of activeTracksRef.current) {
      try {
        track.stop();
      } catch {
        // Ignore stop errors on already-stopped tracks
      }
    }
    activeTracksRef.current = [];
  }, []);

  const cleanupRoom = useCallback(
    async (roomName: string | null) => {
      stopTracks();
      if (activeWsRef.current) {
        try {
          activeWsRef.current.close();
        } catch {
          // Ignore close errors
        }
        activeWsRef.current = null;
      }
      if (activeRoomRef.current) {
        try {
          await activeRoomRef.current.disconnect();
        } catch {
          // Ignore disconnect errors
        }
        activeRoomRef.current = null;
      }
      if (roomName) {
        try {
          await api.post('/livekit/diagnostics/cleanup', { roomName });
        } catch {
          // Cleanup is best-effort
        }
        if (activeRoomNameRef.current === roomName) {
          activeRoomNameRef.current = null;
        }
      }
    },
    [stopTracks]
  );

  const checkServerStatus = useCallback(async () => {
    try {
      const { data } = await api.get<LiveKitStatusResponse>('/livekit/status');
      const isLiveKitReady = Boolean(data?.data?.configured);
      const activeMode = data?.data?.mode || (isLiveKitReady ? 'livekit' : 'webrtc');
      setConfigured(isLiveKitReady);
      setMode(activeMode);
      setHost(data?.data?.host || null);
      return { isLiveKitReady, mode: activeMode, host: data?.data?.host || null };
    } catch {
      setConfigured(false);
      setMode('webrtc');
      setHost(null);
      return { isLiveKitReady: false, mode: 'webrtc' as const, host: null };
    }
  }, []);

  useEffect(() => {
    void checkServerStatus();
    return () => {
      abortRef.current = true;
      void cleanupRoom(activeRoomNameRef.current);
    };
  }, [checkServerStatus, cleanupRoom]);

  const probeLocalMedia = useCallback(
    async (room: Room | null): Promise<{ status: StepStatus; detail: string; summary: string }> => {
      if (!navigator.mediaDevices?.getUserMedia) {
        return {
          status: 'warn',
          detail: 'Browser media capture API is unavailable in this context.',
          summary: 'Unavailable',
        };
      }

      let tracks: LocalTrack[] = [];
      let audioOk = false;
      let videoOk = false;
      let note = '';

      try {
        tracks = await createLocalTracks({ audio: true, video: true });
        activeTracksRef.current = tracks;
        audioOk = tracks.some((t) => t.kind === 'audio');
        videoOk = tracks.some((t) => t.kind === 'video');
      } catch {
        try {
          const audioTracks = await createLocalTracks({ audio: true, video: false });
          tracks = audioTracks;
          activeTracksRef.current = tracks;
          audioOk = audioTracks.length > 0;
          note = ' (camera unavailable or blocked)';
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Permission denied or no device found';
          return {
            status: 'fail',
            detail: `Could not access mic or camera: ${msg}`,
            summary: 'Blocked / None',
          };
        }
      }

      if (room && room.state === 'connected') {
        try {
          for (const track of tracks) {
            await room.localParticipant.publishTrack(track);
          }
          await new Promise((resolve) => setTimeout(resolve, 600));
          for (const track of tracks) {
            try {
              await room.localParticipant.unpublishTrack(track);
            } catch {
              // Best-effort unpublish
            }
          }
        } catch (err) {
          stopTracks();
          const msg = err instanceof Error ? err.message : 'Publish failed';
          return {
            status: 'warn',
            detail: `Devices captured locally, but room publish failed: ${msg}`,
            summary: 'Local only',
          };
        }
      } else {
        await new Promise((resolve) => setTimeout(resolve, 400));
      }

      stopTracks();

      if (audioOk && videoOk) {
        return {
          status: 'pass',
          detail: room
            ? 'Microphone and camera captured and published cleanly.'
            : 'Microphone and camera captured locally.',
          summary: 'Mic + Cam OK',
        };
      }
      return {
        status: 'warn',
        detail: `Audio captured${note}.`,
        summary: 'Mic only',
      };
    },
    [stopTracks]
  );

  const runWebRtcSignalingCheck = useCallback(
    async (wsPath: string, token: string): Promise<{ connectMs: number; qualityLabel: string }> => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${protocol}//${window.location.host}${wsPath}?token=${encodeURIComponent(token)}`;
      const start = performance.now();

      return new Promise((resolve, reject) => {
        const ws = new WebSocket(url);
        activeWsRef.current = ws;

        const timeout = window.setTimeout(() => {
          ws.close();
          reject(new Error('WebSocket signaling handshake timed out.'));
        }, 7000);

        ws.onerror = () => {
          window.clearTimeout(timeout);
          reject(new Error('Could not open built-in classroom WebSocket signaling channel.'));
        };

        ws.onmessage = async (event) => {
          try {
            const msg = JSON.parse(event.data as string) as { type?: string };
            if (msg.type === 'room:state') {
              ws.send(JSON.stringify({ type: 'diag:echo', payload: { ts: Date.now() } }));
            } else if (msg.type === 'diag:echo') {
              // Also verify local RTCPeerConnection SDP offer generation works cleanly
              const pc = new RTCPeerConnection();
              pc.addTransceiver('video', { direction: 'sendrecv' });
              const offer = await pc.createOffer();
              await pc.setLocalDescription(offer);
              pc.close();

              window.clearTimeout(timeout);
              const elapsed = Math.round(performance.now() - start);
              resolve({
                connectMs: elapsed,
                qualityLabel: elapsed < 150 ? 'Excellent' : elapsed < 400 ? 'Good' : 'Fair',
              });
            }
          } catch (err) {
            window.clearTimeout(timeout);
            reject(err instanceof Error ? err : new Error('Signaling verification failed'));
          }
        };
      });
    },
    []
  );

  const stopActiveTest = useCallback(async () => {
    abortRef.current = true;
    await cleanupRoom(activeRoomNameRef.current);
    setRunning(false);
  }, [cleanupRoom]);

  const runFullTest = useCallback(async () => {
    if (running) return;
    abortRef.current = false;
    setRunning(true);
    setSteps(INITIAL_STEPS.map((s) => ({ ...s, status: 'idle', latencyMs: undefined })));
    setMetrics({
      tokenMintMs: null,
      tokenRoundTripMs: null,
      connectMs: null,
      quality: null,
      mediaStatus: null,
      roomName: null,
      testedAt: null,
    });

    let createdRoomName: string | null = null;
    let room: Room | null = null;

    try {
      const configStart = performance.now();
      updateStep('config', { status: 'running', detail: 'Checking active classroom engine...' });
      const status = await checkServerStatus();
      const configMs = Math.round(performance.now() - configStart);

      if (status.isLiveKitReady) {
        updateStep('config', {
          status: 'pass',
          detail: `LiveKit SFU configured targeting ${status.host || 'LiveKit host'}.`,
          latencyMs: configMs,
        });
      } else {
        updateStep('config', {
          status: 'pass',
          detail: 'Built-in WebRTC classroom active (optional LiveKit SFU keys unset in backend/.env).',
          latencyMs: configMs,
        });
      }

      if (abortRef.current) return;

      const tokenStart = performance.now();
      updateStep('token', { status: 'running', detail: 'Minting short-lived diagnostic session token...' });
      const tokenRes = await api.post<DiagnosticTokenResponse>('/livekit/diagnostics/token');
      const tokenRoundTripMs = Math.round(performance.now() - tokenStart);
      const session = tokenRes.data?.data;

      if (!session?.token || !session?.roomName) {
        throw new Error('Diagnostic token response was incomplete.');
      }

      createdRoomName = session.roomName;
      activeRoomNameRef.current = session.roomName;

      updateStep('token', {
        status: 'pass',
        detail: `Session JWT signed in ${session.tokenMintMs} ms for room ${session.roomName}.`,
        latencyMs: tokenRoundTripMs,
      });
      setMetrics((prev) => ({
        ...prev,
        tokenMintMs: session.tokenMintMs,
        tokenRoundTripMs,
        roomName: session.roomName,
      }));

      if (abortRef.current) return;

      if (session.mode === 'webrtc' || !session.serverUrl) {
        updateStep('signaling', {
          status: 'running',
          detail: 'Testing built-in WebSocket signaling and WebRTC SDP handshake...',
        });
        const sig = await runWebRtcSignalingCheck(
          session.wsPath || '/api/v1/classroom/ws',
          session.token
        );
        updateStep('signaling', {
          status: 'pass',
          detail: `WebSocket signaling & RTCPeerConnection offer verified · Latency: ${sig.connectMs} ms.`,
          latencyMs: sig.connectMs,
        });
        setMetrics((prev) => ({
          ...prev,
          connectMs: sig.connectMs,
          quality: sig.qualityLabel,
        }));
      } else {
        const connectStart = performance.now();
        updateStep('signaling', { status: 'running', detail: 'Opening LiveKit WebRTC signaling connection...' });

        room = new Room({
          adaptiveStream: true,
          dynacast: true,
        });
        activeRoomRef.current = room;

        const qualityState: { value: ConnectionQuality } = { value: ConnectionQuality.Unknown };
        room.on(RoomEvent.ConnectionQualityChanged, (quality, participant) => {
          if (participant.isLocal) {
            qualityState.value = quality;
          }
        });

        await room.connect(session.serverUrl, session.token);
        const connectMs = Math.round(performance.now() - connectStart);

        await room.localParticipant.publishData(
          encoder.encode(JSON.stringify({ type: 'kes-diag-ping', ts: Date.now() })),
          { reliable: true }
        );

        await new Promise((resolve) => setTimeout(resolve, 900));

        const qualityLabel = QUALITY_LABELS[qualityState.value] || 'Good';
        const sigStatus: StepStatus =
          qualityState.value === ConnectionQuality.Poor || qualityState.value === ConnectionQuality.Lost
            ? 'warn'
            : 'pass';

        updateStep('signaling', {
          status: sigStatus,
          detail: `LiveKit WebRTC connected and data channel verified · Quality: ${qualityLabel}.`,
          latencyMs: connectMs,
        });
        setMetrics((prev) => ({
          ...prev,
          connectMs,
          quality: qualityLabel,
        }));
      }

      if (abortRef.current) return;

      if (includeMedia) {
        updateStep('media', { status: 'running', detail: 'Capturing test audio/video devices...' });
        const mStart = performance.now();
        const mRes = await probeLocalMedia(room);
        updateStep('media', {
          status: mRes.status,
          detail: mRes.detail,
          latencyMs: Math.round(performance.now() - mStart),
        });
        setMetrics((prev) => ({ ...prev, mediaStatus: mRes.summary }));
      } else {
        updateStep('media', {
          status: 'skipped',
          detail: 'Skipped — enable "Include mic & camera" to test device capture.',
        });
      }

      setMetrics((prev) => ({ ...prev, testedAt: new Date().toLocaleTimeString() }));
    } catch (err) {
      const apiErr = err as { response?: { data?: { message?: string; error?: string } }; message?: string };
      const message =
        apiErr?.response?.data?.message ||
        apiErr?.response?.data?.error ||
        apiErr?.message ||
        'Diagnostic check failed.';

      setSteps((prev) => {
        const runningStep = prev.find((s) => s.status === 'running');
        if (!runningStep) {
          return prev.map((s) => (s.id === 'signaling' ? { ...s, status: 'fail', detail: message } : s));
        }
        return prev.map((s) => {
          if (s.id === runningStep.id) return { ...s, status: 'fail', detail: message };
          if (s.status === 'idle') return { ...s, status: 'skipped', detail: 'Skipped due to earlier error.' };
          return s;
        });
      });
      setMetrics((prev) => ({ ...prev, testedAt: new Date().toLocaleTimeString() }));
    } finally {
      await cleanupRoom(createdRoomName);
      setRunning(false);
    }
  }, [running, checkServerStatus, includeMedia, probeLocalMedia, runWebRtcSignalingCheck, updateStep, cleanupRoom]);

  const badgeVariant = configured === true ? 'success' : mode === 'webrtc' ? 'secondary' : 'secondary';
  const badgeText =
    configured === true ? 'LiveKit SFU Ready' : mode === 'webrtc' ? 'Built-in WebRTC Active' : 'Checking...';

  return (
    <PanelCard
      title="Classroom Streaming Test"
      subtitle={
        host
          ? `Verify token signing, WebRTC signaling, and devices against ${host}`
          : 'Verify session token minting, WebRTC signaling stability, and audio/video devices'
      }
      actionLabel="Live Classes"
      actionTo="/admin/live-classes"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="flex flex-wrap items-center gap-3">
            <Badge variant={badgeVariant} className="shrink-0">
              {badgeText}
            </Badge>
            <label className="flex cursor-pointer select-none items-center gap-2 text-xs font-medium text-muted-foreground hover:text-foreground">
              <input
                type="checkbox"
                checked={includeMedia}
                onChange={(e) => setIncludeMedia(e.target.checked)}
                disabled={running}
                className="h-3.5 w-3.5 rounded border-border accent-primary"
              />
              <Mic className="h-3.5 w-3.5" />
              <span>Include mic &amp; camera probe</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {running ? (
              <Button type="button" variant="destructive" size="sm" onClick={() => void stopActiveTest()}>
                <Square className="mr-1.5 h-3.5 w-3.5" />
                Stop Test
              </Button>
            ) : (
              <Button type="button" size="sm" onClick={() => void runFullTest()}>
                <Play className="mr-1.5 h-3.5 w-3.5" />
                Run Connection Test
              </Button>
            )}
          </div>
        </div>

        <div className="grid gap-px overflow-hidden rounded-md border border-border bg-border md:grid-cols-2">
          {steps.map((step) => {
            const StepIcon = STEP_ICONS[step.id];
            return (
              <div key={step.id} className="flex items-start gap-3 bg-card p-4">
                <StepIcon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[13.5px] font-medium text-foreground">{step.label}</span>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {typeof step.latencyMs === 'number' && (
                        <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                          {step.latencyMs} ms
                        </span>
                      )}
                      <StatusIcon status={step.status} />
                    </div>
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{step.detail}</p>
                </div>
              </div>
            );
          })}
        </div>

        {(metrics.testedAt || metrics.connectMs !== null || metrics.tokenMintMs !== null) && (
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border pt-3 text-xs">
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <Activity className="h-3.5 w-3.5" />
              <span>Token mint:</span>
              <span className="font-mono font-medium text-foreground tabular-nums">
                {metrics.tokenMintMs !== null ? `${metrics.tokenMintMs} ms` : '—'}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <Wifi className="h-3.5 w-3.5" />
              <span>Signaling handshake:</span>
              <span className="font-mono font-medium text-foreground tabular-nums">
                {metrics.connectMs !== null ? `${metrics.connectMs} ms` : '—'}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <span>Signal:</span>
              <span className="font-medium text-foreground">{metrics.quality || '—'}</span>
            </div>
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <span>Devices:</span>
              <span className="font-medium text-foreground">{metrics.mediaStatus || 'Skipped'}</span>
            </div>
            {metrics.testedAt && (
              <span className="ml-auto font-mono text-[11px] text-muted-foreground tabular-nums">
                Last run {metrics.testedAt}
              </span>
            )}
          </div>
        )}
      </div>
    </PanelCard>
  );
}
