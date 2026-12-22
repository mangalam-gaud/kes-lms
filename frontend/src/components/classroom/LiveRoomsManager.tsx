import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronDown,
  ChevronUp,
  Hand,
  Loader2,
  Mic,
  MicOff,
  Radio,
  RefreshCw,
  Square,
  UserCheck,
  UserX,
  Users,
  Video,
  VideoOff,
  VolumeX,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

function getCsrfHeaders(): Record<string, string> {
  const match = document.cookie.match(/(?:^|;\s*)csrf-token=([^;]*)/);
  return match && match[1] ? { 'X-CSRF-Token': decodeURIComponent(match[1]) } : {};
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

export interface ActiveClassroomRoom {
  lectureId: string;
  roomName: string;
  mode: 'livekit' | 'webrtc';
  participantCount: number;
  participants: ManagedParticipant[];
  lecture: {
    id: string;
    title: string;
    status: string;
    scheduledAt: string;
    joinCode?: string;
    subject: { name: string; code: string };
    batch: { name: string };
    teacher: { firstName: string; lastName: string };
  };
}

interface LiveKitStatusInfo {
  configured: boolean;
  mode: 'livekit' | 'webrtc';
  webrtcAvailable: boolean;
  host?: string;
  recommendedMaxPerRoom?: number;
}

interface LiveRoomsManagerProps {
  portalRole: 'admin' | 'teacher';
}

export function LiveRoomsManager({ portalRole }: LiveRoomsManagerProps) {
  const [rooms, setRooms] = useState<ActiveClassroomRoom[]>([]);
  const [status, setStatus] = useState<LiveKitStatusInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [expandedRooms, setExpandedRooms] = useState<Record<string, boolean>>({});
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [showSetupNote, setShowSetupNote] = useState(false);

  const loadData = useCallback(async (isBackground = false) => {
    if (!isBackground) {
      setRefreshing(true);
    }
    try {
      const [statusRes, roomsRes] = await Promise.all([
        fetch(`${API_BASE}/livekit/status`, { credentials: 'include' }),
        fetch(`${API_BASE}/livekit/rooms`, { credentials: 'include' }),
      ]);

      if (statusRes.ok) {
        const statusJson = await statusRes.json();
        if (statusJson?.data) {
          setStatus(statusJson.data as LiveKitStatusInfo);
        }
      }

      const roomsJson = await roomsRes.json();
      if (!roomsRes.ok) {
        throw new Error(roomsJson.message || roomsJson.error || 'Failed to load live rooms');
      }
      setRooms((roomsJson.data || []) as ActiveClassroomRoom[]);
    } catch (err: unknown) {
      if (!isBackground) {
        toast.error(err instanceof Error ? err.message : 'Failed to load live classrooms');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadData(false);
    const interval = window.setInterval(() => {
      void loadData(true);
    }, 10000);
    return () => window.clearInterval(interval);
  }, [loadData]);

  function toggleRoster(lectureId: string) {
    setExpandedRooms((prev) => ({
      ...prev,
      [lectureId]: !prev[lectureId],
    }));
  }

  async function handleMuteAll(lectureId: string) {
    const key = `mute-all:${lectureId}`;
    setBusyKey(key);
    try {
      const res = await fetch(`${API_BASE}/livekit/lectures/${lectureId}/mute-all`, {
        method: 'POST',
        credentials: 'include',
        headers: getCsrfHeaders(),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || json.error || 'Failed to mute student speakers');
      const count = json.data?.mutedCount ?? 0;
      toast.success(count > 0 ? `Muted ${count} student speaker${count === 1 ? '' : 's'}` : 'All students muted');
      await loadData(true);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to mute students');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleTogglePermission(lectureId: string, participant: ManagedParticipant) {
    const nextAllow = !participant.canPublish;
    const key = `perm:${lectureId}:${participant.identity}`;
    setBusyKey(key);
    try {
      const res = await fetch(
        `${API_BASE}/livekit/lectures/${lectureId}/participants/${encodeURIComponent(participant.identity)}/permission`,
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            ...getCsrfHeaders(),
          },
          body: JSON.stringify({ allowPublish: nextAllow }),
        }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || json.error || 'Failed to update mic permission');
      toast.success(nextAllow ? `Allowed ${participant.name} to speak` : `Muted ${participant.name}`);
      await loadData(true);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to update permission');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleKick(lectureId: string, participant: ManagedParticipant) {
    const key = `kick:${lectureId}:${participant.identity}`;
    setBusyKey(key);
    try {
      const res = await fetch(
        `${API_BASE}/livekit/lectures/${lectureId}/participants/${encodeURIComponent(participant.identity)}/kick`,
        {
          method: 'POST',
          credentials: 'include',
          headers: getCsrfHeaders(),
        }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || json.error || 'Failed to remove participant');
      toast.success(`Removed ${participant.name} from the classroom`);
      await loadData(true);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to remove participant');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleEndClass(lectureId: string) {
    const key = `end:${lectureId}`;
    setBusyKey(key);
    try {
      const res = await fetch(`${API_BASE}/lectures/${lectureId}/end`, {
        method: 'POST',
        credentials: 'include',
        headers: getCsrfHeaders(),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || json.error || 'Failed to end class');
      toast.success('Class ended');
      await loadData(true);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to end class');
    } finally {
      setBusyKey(null);
    }
  }

  const maxPerRoom = status?.recommendedMaxPerRoom ?? 15;
  const totalParticipants = rooms.reduce((sum, room) => sum + room.participantCount, 0);
  const joinBasePath = portalRole === 'admin' ? '/admin/live-classes' : '/teacher/live';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-[-0.02em] text-foreground">
            Live Classes
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Monitor active classrooms, moderate student microphones, and track room load in real time.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {status && (
            <Badge variant={status.configured ? 'success' : 'secondary'}>
              {status.configured ? 'LiveKit SFU Active' : 'Built-in WebRTC Active'}
            </Badge>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadData(false)}
            disabled={refreshing}
          >
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Hairline Capacity & Load Ledger Strip */}
      <div className="grid grid-cols-2 border-y border-border bg-card/50 sm:grid-cols-4">
        <div className="border-b border-r border-border px-4 py-3 sm:border-b-0">
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            Media Engine
          </p>
          <p className="mt-1 font-display text-base font-semibold text-foreground">
            {status?.configured ? 'LiveKit SFU' : 'Built-in WebRTC'}
          </p>
          {status?.host && (
            <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">{status.host}</p>
          )}
        </div>
        <div className="border-b border-border px-4 py-3 sm:border-b-0 sm:border-r">
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            Room Capacity
          </p>
          <p className="mt-1 font-display text-base font-semibold tabular-nums text-foreground">
            {maxPerRoom} <span className="font-sans text-xs font-normal text-muted-foreground">/ room</span>
          </p>
        </div>
        <div className="border-r border-border px-4 py-3">
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            Active Rooms
          </p>
          <p className="mt-1 font-display text-base font-semibold tabular-nums text-foreground">
            {rooms.length}
          </p>
        </div>
        <div className="px-4 py-3">
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            Live Participants
          </p>
          <p className="mt-1 font-display text-base font-semibold tabular-nums text-foreground">
            {totalParticipants}
          </p>
        </div>
      </div>

      {status && !status.configured && (
        <div className="rounded-lg border border-border bg-secondary/40 px-4 py-3 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 text-foreground">
              <Radio className="h-4 w-4 shrink-0 text-primary" />
              <span>
                Running on <span className="font-medium">built-in WebRTC</span> (recommended up to{' '}
                <span className="font-mono tabular-nums">{maxPerRoom}</span> participants per room).
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowSetupNote((v) => !v)}
              className="text-xs font-medium text-primary underline-offset-4 hover:underline"
            >
              {showSetupNote ? 'Hide SFU scaling instructions' : 'Scale to 300+ with LiveKit SFU'}
            </button>
          </div>
          {showSetupNote && (
            <p className="mt-2 border-t border-border/70 pt-2 text-xs leading-relaxed text-muted-foreground">
              To upgrade classroom rooms from ~15 peers to 300+ concurrent learners with simulcast SFU routing, set{' '}
              <code className="rounded bg-secondary px-1 py-0.5 font-mono text-foreground">LIVEKIT_URL</code>,{' '}
              <code className="rounded bg-secondary px-1 py-0.5 font-mono text-foreground">LIVEKIT_API_KEY</code>, and{' '}
              <code className="rounded bg-secondary px-1 py-0.5 font-mono text-foreground">LIVEKIT_API_SECRET</code>{' '}
              in <code className="font-mono text-foreground">backend/.env</code> and restart the server.
            </p>
          )}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-7 w-7 animate-spin text-primary" />
        </div>
      ) : rooms.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            {portalRole === 'admin'
              ? 'No live classrooms currently active.'
              : 'No live classes currently. Start a scheduled lecture to launch its video classroom.'}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {rooms.map((room) => {
            const l = room.lecture;
            const isExpanded = Boolean(expandedRooms[room.lectureId]);
            const raisedHands = room.participants.filter((p) => p.handRaised).length;
            const activeSpeakers = room.participants.filter((p) => !p.isHost && p.canPublish).length;
            const loadPct = Math.min(100, Math.round((room.participantCount / Math.max(1, maxPerRoom)) * 100));

            return (
              <Card key={room.lectureId} className="overflow-hidden">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <CardTitle className="font-display text-base sm:text-lg">{l.title}</CardTitle>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {l.subject.name} ({l.subject.code}) &middot; {l.batch.name}
                      </p>
                    </div>
                    <Badge variant="destructive" className="shrink-0">
                      Live
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs sm:grid-cols-3">
                    {portalRole === 'admin' && (
                      <div>
                        <span className="text-muted-foreground">Faculty: </span>
                        <span className="font-medium text-foreground">
                          {l.teacher.firstName} {l.teacher.lastName}
                        </span>
                      </div>
                    )}
                    <div>
                      <span className="text-muted-foreground">Connected: </span>
                      <span className="font-mono font-medium tabular-nums text-foreground">
                        {room.participantCount} / {maxPerRoom}
                      </span>
                    </div>
                    {l.joinCode && (
                      <div>
                        <span className="text-muted-foreground">Join code: </span>
                        <span className="font-mono font-medium tabular-nums text-foreground">
                          {l.joinCode}
                        </span>
                      </div>
                    )}
                    <div>
                      <span className="text-muted-foreground">Speakers: </span>
                      <span className="font-mono tabular-nums text-foreground">{activeSpeakers}</span>
                    </div>
                    {raisedHands > 0 && (
                      <div className="text-amber-700 dark:text-amber-400">
                        <Hand className="mr-1 inline h-3.5 w-3.5" />
                        <span className="font-mono tabular-nums">{raisedHands}</span> raised
                      </div>
                    )}
                  </div>

                  {/* Subtle Room Load Meter */}
                  <div className="space-y-1">
                    <div className="h-1.5 w-full overflow-hidden rounded-sm bg-secondary">
                      <div
                        className={`h-full transition-all ${
                          loadPct >= 85 ? 'bg-destructive' : loadPct >= 60 ? 'bg-amber-600' : 'bg-primary'
                        }`}
                        style={{ width: `${Math.max(loadPct, room.participantCount > 0 ? 4 : 0)}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button size="sm" asChild>
                      <Link to={`${joinBasePath}/${room.lectureId}`}>
                        <Video className="mr-1.5 h-3.5 w-3.5" /> Join class
                      </Link>
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void handleMuteAll(room.lectureId)}
                      disabled={busyKey === `mute-all:${room.lectureId}` || room.participantCount === 0}
                    >
                      <VolumeX className="mr-1.5 h-3.5 w-3.5" /> Mute all
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => toggleRoster(room.lectureId)}
                    >
                      <Users className="mr-1.5 h-3.5 w-3.5" />
                      Roster ({room.participants.length})
                      {isExpanded ? (
                        <ChevronUp className="ml-1 h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="ml-1 h-3.5 w-3.5" />
                      )}
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => void handleEndClass(room.lectureId)}
                      disabled={busyKey === `end:${room.lectureId}`}
                    >
                      <Square className="mr-1.5 h-3.5 w-3.5" /> End
                    </Button>
                  </div>

                  {isExpanded && (
                    <div className="rounded-md border border-border bg-secondary/20">
                      {room.participants.length === 0 ? (
                        <div className="px-3 py-4 text-center text-xs text-muted-foreground">
                          No participants connected to the media room yet.
                        </div>
                      ) : (
                        <div className="divide-y divide-border">
                          {room.participants.map((p) => (
                            <div
                              key={p.identity}
                              className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
                            >
                              <div className="flex min-w-0 items-center gap-2">
                                <span className="truncate font-medium text-foreground">{p.name}</span>
                                <span className="border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                                  {p.role}
                                </span>
                                {p.handRaised && (
                                  <span
                                    title="Hand raised"
                                    className="inline-flex items-center gap-0.5 text-amber-700 dark:text-amber-400"
                                  >
                                    <Hand className="h-3.5 w-3.5" />
                                  </span>
                                )}
                                <span className="inline-flex items-center gap-1 text-muted-foreground">
                                  {p.micOn ? (
                                    <Mic className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                                  ) : (
                                    <MicOff className="h-3.5 w-3.5" />
                                  )}
                                  {p.camOn ? (
                                    <Video className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                                  ) : (
                                    <VideoOff className="h-3.5 w-3.5" />
                                  )}
                                </span>
                              </div>

                              {!p.isHost && (
                                <div className="flex items-center gap-1.5">
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant={p.canPublish ? 'secondary' : 'outline'}
                                    className="h-7 px-2 text-xs"
                                    disabled={busyKey === `perm:${room.lectureId}:${p.identity}`}
                                    onClick={() => void handleTogglePermission(room.lectureId, p)}
                                  >
                                    {p.canPublish ? (
                                      <>
                                        <MicOff className="mr-1 h-3 w-3" /> Mute mic
                                      </>
                                    ) : (
                                      <>
                                        <UserCheck className="mr-1 h-3 w-3" /> Allow mic
                                      </>
                                    )}
                                  </Button>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    className="h-7 px-2 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                                    title="Remove participant"
                                    disabled={busyKey === `kick:${room.lectureId}:${p.identity}`}
                                    onClick={() => void handleKick(room.lectureId, p)}
                                  >
                                    <UserX className="h-3.5 w-3.5" />
                                  </Button>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
