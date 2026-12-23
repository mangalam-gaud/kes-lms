import { useState, useEffect, useRef, useCallback } from 'react';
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
  id: 'engine' | 'token' | 'signaling' | 'media';
  label: string;
  status: StepStatus;
  detail: string;
  latencyMs?: number;
}

interface ClassroomStatusResponse {
  success: boolean;
  data?: {
    mode: 'webrtc';
    webrtcAvailable: boolean;
    wsPath?: string;
    recommendedMaxPerRoom?: number;
  };
}

interface DiagnosticTokenResponse {
  success: boolean;
  data?: {
    mode: 'webrtc';
    token: string;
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
    id: 'engine',
    label: 'Classroom service',
    status: 'idle',
    detail: 'Confirm live classes are available.',
  },
  {
    id: 'token',
    label: 'Access check',
    status: 'idle',
    detail: 'Verify session access for a test room.',
  },
  {
    id: 'signaling',
    label: 'Connection test',
    status: 'idle',
    detail: 'Confirm live room connectivity and response time.',
  },
  {
    id: 'media',
    label: 'Audio & video devices',
    status: 'idle',
    detail: 'Optional microphone and camera check.',
  },
];

const STEP_ICONS = {
  engine: Server,
  token: KeyRound,
  signaling: Wifi,
  media: Video,
} as const;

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

export default function ClassroomDiagnosticsWidget() {
  const [ready, setReady] = useState<boolean | null>(null);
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

  const activeWsRef = useRef<WebSocket | null>(null);
  const activeStreamRef = useRef<MediaStream | null>(null);
  const activeRoomNameRef = useRef<string | null>(null);
  const abortRef = useRef(false);

  const updateStep = useCallback(
    (id: DiagnosticStep['id'], patch: Partial<Omit<DiagnosticStep, 'id'>>) => {
      setSteps((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
    },
    []
  );

  const stopTracks = useCallback(() => {
    if (activeStreamRef.current) {
      for (const track of activeStreamRef.current.getTracks()) {
        try {
          track.stop();
        } catch {
          // Ignore stop errors on already-stopped tracks
        }
      }
      activeStreamRef.current = null;
    }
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
      if (roomName) {
        try {
          await api.post('/classroom/diagnostics/cleanup', { roomName });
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
      const { data } = await api.get<ClassroomStatusResponse>('/classroom/status');
      const available = Boolean(data?.data?.webrtcAvailable);
      setReady(available);
      return available;
    } catch {
      setReady(false);
      return false;
    }
  }, []);

  useEffect(() => {
    void checkServerStatus();
    return () => {
      abortRef.current = true;
      void cleanupRoom(activeRoomNameRef.current);
    };
  }, [checkServerStatus, cleanupRoom]);

  const probeLocalMedia = useCallback(async (): Promise<{
    status: StepStatus;
    detail: string;
    summary: string;
  }> => {
    if (!navigator.mediaDevices?.getUserMedia) {
      return {
        status: 'warn',
        detail: 'Camera and microphone access is unavailable in this browser.',
        summary: 'Unavailable',
      };
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
      activeStreamRef.current = stream;
      await new Promise((resolve) => setTimeout(resolve, 400));
      stopTracks();
      return {
        status: 'pass',
        detail: 'Microphone and camera are ready.',
        summary: 'Mic + Cam OK',
      };
    } catch {
      try {
        const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
        activeStreamRef.current = audioStream;
        await new Promise((resolve) => setTimeout(resolve, 400));
        stopTracks();
        return {
          status: 'warn',
          detail: 'Audio captured (camera unavailable or blocked).',
          summary: 'Mic only',
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Permission denied or no device found';
        return {
          status: 'fail',
          detail: `Could not access mic or camera: ${msg}`,
          summary: 'Blocked / None',
        };
      }
    }
  }, [stopTracks]);

  const runSignalingCheck = useCallback(
    async (wsPath: string, token: string): Promise<{ connectMs: number; qualityLabel: string }> => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${protocol}//${window.location.host}${wsPath}?token=${encodeURIComponent(token)}`;
      const start = performance.now();

      return new Promise((resolve, reject) => {
        const ws = new WebSocket(url);
        activeWsRef.current = ws;

        const timeout = window.setTimeout(() => {
          ws.close();
          reject(new Error('Connection check timed out.'));
        }, 7000);

        ws.onerror = () => {
          window.clearTimeout(timeout);
          reject(new Error('Could not connect to the classroom service.'));
        };

        ws.onmessage = async (event) => {
          try {
            const msg = JSON.parse(event.data as string) as { type?: string };
            if (msg.type === 'room:state') {
              ws.send(JSON.stringify({ type: 'diag:echo', payload: { ts: Date.now() } }));
            } else if (msg.type === 'diag:echo') {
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
            reject(err instanceof Error ? err : new Error('Connection check failed.'));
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

    try {
      const engineStart = performance.now();
      updateStep('engine', { status: 'running', detail: 'Checking live class availability...' });
      const available = await checkServerStatus();
      const engineMs = Math.round(performance.now() - engineStart);

      if (!available) {
        throw new Error('Live classroom service is currently unavailable.');
      }
      updateStep('engine', {
        status: 'pass',
        detail: 'Live classroom service is online.',
        latencyMs: engineMs,
      });

      if (abortRef.current) return;

      const tokenStart = performance.now();
      updateStep('token', { status: 'running', detail: 'Checking room access...' });
      const tokenRes = await api.post<DiagnosticTokenResponse>('/classroom/diagnostics/token');
      const tokenRoundTripMs = Math.round(performance.now() - tokenStart);
      const session = tokenRes.data?.data;

      if (!session?.token || !session?.roomName) {
        throw new Error('Could not verify room access.');
      }

      createdRoomName = session.roomName;
      activeRoomNameRef.current = session.roomName;

      updateStep('token', {
        status: 'pass',
        detail: 'Room access verified.',
        latencyMs: tokenRoundTripMs,
      });
      setMetrics((prev) => ({
        ...prev,
        tokenMintMs: session.tokenMintMs,
        tokenRoundTripMs,
        roomName: session.roomName,
      }));

      if (abortRef.current) return;

      updateStep('signaling', {
        status: 'running',
        detail: 'Testing live room connection...',
      });
      const sig = await runSignalingCheck(
        session.wsPath || '/api/v1/classroom/ws',
        session.token
      );
      updateStep('signaling', {
        status: 'pass',
        detail: `Connected cleanly · Response: ${sig.connectMs} ms.`,
        latencyMs: sig.connectMs,
      });
      setMetrics((prev) => ({
        ...prev,
        connectMs: sig.connectMs,
        quality: sig.qualityLabel,
      }));

      if (abortRef.current) return;

      if (includeMedia) {
        updateStep('media', { status: 'running', detail: 'Capturing test audio/video devices...' });
        const mStart = performance.now();
        const mRes = await probeLocalMedia();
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
  }, [running, checkServerStatus, includeMedia, probeLocalMedia, runSignalingCheck, updateStep, cleanupRoom]);

  const badgeVariant = ready ? 'success' : 'secondary';
  const badgeText = ready === null ? 'Checking...' : ready ? 'Ready' : 'Unavailable';

  return (
    <PanelCard
      title="Connection Check"
      subtitle="Check session access and audio/video devices"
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
                className="h-3.5 w-3.5 rounded-sm border-border accent-primary"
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

        <div className="grid gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-2">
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
              <span>Access:</span>
              <span className="font-mono font-medium text-foreground tabular-nums">
                {metrics.tokenRoundTripMs !== null ? `${metrics.tokenRoundTripMs} ms` : '—'}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <Wifi className="h-3.5 w-3.5" />
              <span>Response:</span>
              <span className="font-mono font-medium text-foreground tabular-nums">
                {metrics.connectMs !== null ? `${metrics.connectMs} ms` : '—'}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <span>Quality:</span>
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
