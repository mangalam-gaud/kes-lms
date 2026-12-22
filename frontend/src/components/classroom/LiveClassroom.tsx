import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LiveKitRoom,
  VideoConference,
  useParticipants,
  useDataChannel,
  useLocalParticipant,
} from '@livekit/components-react';
import '@livekit/components-styles';
import {
  ArrowLeft,
  Copy,
  Check,
  Hand,
  Loader2,
  Mic,
  MicOff,
  Radio,
  RefreshCw,
  Square,
  Users,
  UserX,
  VolumeX,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import WebRtcClassroom, { type JoinLecture, type WebRtcSessionPayload } from './WebRtcClassroom';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';
const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

function getCsrfHeaders(): Record<string, string> {
  const match = document.cookie.match(/(?:^|;\s*)csrf-token=([^;]*)/);
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (match && match[1]) {
    headers['X-CSRF-Token'] = decodeURIComponent(match[1]);
  }
  return headers;
}

interface LiveKitTokenPayload {
  mode?: 'livekit';
  token: string;
  serverUrl: string;
  roomName: string;
  identity: string;
  displayName: string;
  role: string;
  canPublish: boolean;
  isHost: boolean;
  lecture: JoinLecture;
}

type SessionPayload = LiveKitTokenPayload | WebRtcSessionPayload;

interface ClassroomControlsBarProps {
  lecture: JoinLecture;
  isHost: boolean;
  backPath: string;
  onEndClass: () => Promise<void>;
  ending: boolean;
}

function parseParticipantRole(metadata?: string): string {
  if (!metadata) return 'STUDENT';
  try {
    const parsed = JSON.parse(metadata) as { role?: string };
    return typeof parsed.role === 'string' ? parsed.role : 'STUDENT';
  } catch {
    return 'STUDENT';
  }
}

function ClassroomToolbar({
  lecture,
  isHost,
  backPath,
  onEndClass,
  ending,
}: ClassroomControlsBarProps) {
  const navigate = useNavigate();
  const participants = useParticipants();
  const { localParticipant } = useLocalParticipant();

  const [copied, setCopied] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [handRaised, setHandRaised] = useState(false);
  const [raisedHands, setRaisedHands] = useState<Record<string, string>>({});
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const { send } = useDataChannel('kes-raise-hand', (msg) => {
    try {
      const payload = JSON.parse(textDecoder.decode(msg.payload)) as {
        type?: string;
        identity?: string;
        name?: string;
        raised?: boolean;
      };
      if (payload.type !== 'raise-hand' || !payload.identity) return;
      const targetId = payload.identity;
      const targetName = payload.name || 'Student';
      setRaisedHands((prev) => {
        const next = { ...prev };
        if (payload.raised) {
          next[targetId] = targetName;
          if (isHost) {
            toast(`${targetName} raised a hand`, { icon: '✋' });
          }
        } else {
          delete next[targetId];
        }
        return next;
      });
    } catch {
      // Ignore malformed data messages
    }
  });

  async function toggleRaiseHand() {
    const next = !handRaised;
    setHandRaised(next);
    try {
      const payload = JSON.stringify({
        type: 'raise-hand',
        identity: localParticipant.identity,
        name: localParticipant.name || 'Student',
        raised: next,
      });
      await send(textEncoder.encode(payload), { reliable: true });
      if (next) toast.success('Hand raised — host notified');
    } catch {
      setHandRaised(!next);
      toast.error('Could not send raise-hand signal');
    }
  }

  async function toggleSpeakerPermission(identity: string, allowPublish: boolean, name: string) {
    setUpdatingId(identity);
    try {
      const res = await fetch(
        `${API_BASE}/livekit/lectures/${encodeURIComponent(lecture.id)}/participants/${encodeURIComponent(identity)}/permission`,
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
      if (allowPublish) {
        setRaisedHands((prev) => {
          const next = { ...prev };
          delete next[identity];
          return next;
        });
      }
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
        `${API_BASE}/livekit/lectures/${encodeURIComponent(lecture.id)}/mute-all`,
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
        `${API_BASE}/livekit/lectures/${encodeURIComponent(lecture.id)}/participants/${encodeURIComponent(identity)}/kick`,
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

  async function copyJoinCode() {
    if (!lecture.joinCode) return;
    try {
      await navigator.clipboard.writeText(lecture.joinCode);
      setCopied(true);
      toast.success('Join code copied');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Could not copy join code');
    }
  }

  const raisedCount = Object.keys(raisedHands).length;

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-surface-800 bg-surface-950 px-3 py-2.5 text-linen-100 sm:px-4">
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
              <h1 className="truncate font-display text-sm font-semibold text-linen-50 sm:text-base">{lecture.title}</h1>
              <Badge variant="destructive" className="shrink-0">
                <Radio className="mr-1 h-2.5 w-2.5" />
                Live
              </Badge>
            </div>
            <p className="truncate text-xs text-surface-400">
              {lecture.subject.name} ({lecture.subject.code}) · {lecture.batch.name}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {lecture.joinCode && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={copyJoinCode}
              className="hidden h-8 border-surface-800 bg-surface-0 px-2.5 font-mono text-xs text-linen-100 hover:bg-surface-900 hover:text-linen-50 md:inline-flex"
            >
              {copied ? <Check className="mr-1.5 h-3.5 w-3.5 text-pine-300" /> : <Copy className="mr-1.5 h-3.5 w-3.5" />}
              {lecture.joinCode}
            </Button>
          )}

          {!isHost && (
            <Button
              type="button"
              size="sm"
              variant={handRaised ? 'default' : 'outline'}
              onClick={toggleRaiseHand}
              className={
                handRaised
                  ? 'h-8 border-brass-400 bg-brass-400 text-pine-950 hover:bg-brass-300'
                  : 'h-8 border-surface-800 bg-surface-0 text-linen-100 hover:bg-surface-900 hover:text-linen-50'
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
            onClick={() => setDrawerOpen((open) => !open)}
            className="relative h-8 border-surface-800 bg-surface-0 px-2.5 text-linen-100 hover:bg-surface-900 hover:text-linen-50"
          >
            <Users className="mr-1.5 h-3.5 w-3.5" />
            <span className="font-mono text-xs tabular-nums">{participants.length}</span>
            {isHost && raisedCount > 0 && (
              <span className="ml-1 rounded-sm bg-brass-400 px-1 font-mono text-[10px] font-semibold tabular-nums text-pine-950">
                {raisedCount}
              </span>
            )}
          </Button>

          {isHost && (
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

      {drawerOpen && (
        <aside className="fixed inset-y-0 right-0 z-40 flex w-full max-w-xs flex-col border-l border-surface-800 bg-surface-950 text-linen-100">
          <div className="flex items-center justify-between border-b border-surface-800 px-4 py-3">
            <div>
              <h2 className="font-display text-sm font-semibold text-linen-50">Participants ({participants.length})</h2>
              {isHost && (
                <p className="text-xs text-surface-400">Manage student mic &amp; camera access</p>
              )}
            </div>
            <div className="flex items-center gap-1">
              {isHost && participants.length > 1 && (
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
                onClick={() => setDrawerOpen(false)}
                className="h-8 w-8 p-0 text-surface-400 hover:bg-surface-900 hover:text-linen-50"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <div className="flex-1 space-y-2 overflow-y-auto p-3">
            {participants.map((p) => {
              const pRole = parseParticipantRole(p.metadata);
              const isRaised = Boolean(raisedHands[p.identity]);
              const canSpeak = Boolean(p.permissions?.canPublish);
              const isSelf = p.identity === localParticipant.identity;
              const name = p.name || p.identity;

              return (
                <div
                  key={p.identity}
                  className="flex items-center justify-between gap-2 rounded-sm border border-surface-800 bg-surface-0 px-3 py-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-medium text-linen-50">
                        {name} {isSelf ? '(You)' : ''}
                      </span>
                      {isRaised && <Hand className="h-3.5 w-3.5 shrink-0 text-brass-400" />}
                    </div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-surface-400">{pRole}</p>
                  </div>

                  {isHost && !isSelf && pRole === 'STUDENT' && (
                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant={canSpeak ? 'default' : 'outline'}
                        disabled={updatingId === p.identity}
                        onClick={() => void toggleSpeakerPermission(p.identity, !canSpeak, name)}
                        className="h-7 px-2 text-xs"
                      >
                        {updatingId === p.identity ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : canSpeak ? (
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
                        onClick={() => void removeParticipant(p.identity, name)}
                        title={`Remove ${name}`}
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
        </aside>
      )}
    </>
  );
}

interface LiveClassroomProps {
  lectureId: string;
  backPath: string;
}

export default function LiveClassroom({ lectureId, backPath }: LiveClassroomProps) {
  const navigate = useNavigate();
  const [session, setSession] = useState<SessionPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [disconnected, setDisconnected] = useState(false);
  const [ending, setEnding] = useState(false);

  const joinClass = useCallback(async () => {
    setLoading(true);
    setError(null);
    setDisconnected(false);

    try {
      const res = await fetch(`${API_BASE}/livekit/lectures/${encodeURIComponent(lectureId)}/token`, {
        method: 'POST',
        credentials: 'include',
        headers: getCsrfHeaders(),
      });
      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.message || json.error || 'Could not join classroom');
      }

      setSession(json.data as SessionPayload);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to connect to live classroom');
    } finally {
      setLoading(false);
    }
  }, [lectureId]);

  useEffect(() => {
    void joinClass();
  }, [joinClass]);

  async function handleEndClass() {
    setEnding(true);
    try {
      const res = await fetch(`${API_BASE}/lectures/${encodeURIComponent(lectureId)}/end`, {
        method: 'POST',
        credentials: 'include',
        headers: getCsrfHeaders(),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || json.error || 'Failed to end class');
      toast.success('Class ended');
      navigate(backPath);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not end class');
    } finally {
      setEnding(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-surface-0 text-linen-100">
        <Loader2 className="h-7 w-7 animate-spin text-brass-400" />
        <p className="text-sm text-surface-400">Connecting to live classroom...</p>
      </div>
    );
  }

  if (error || !session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface-0 p-4 text-linen-100">
        <Card className="w-full max-w-md border-surface-800 bg-surface-950 text-linen-100">
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-lg text-linen-50">Unable to join class</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-surface-400">
            <p>{error || 'Classroom session could not be initialized.'}</p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => navigate(backPath)}>
                <ArrowLeft className="mr-1.5 h-4 w-4" /> Back
              </Button>
              <Button type="button" size="sm" onClick={() => void joinClass()}>
                <RefreshCw className="mr-1.5 h-4 w-4" /> Retry
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (session.mode === 'webrtc') {
    return (
      <WebRtcClassroom
        session={session}
        backPath={backPath}
        onEndClass={handleEndClass}
        ending={ending}
        onRejoin={() => void joinClass()}
      />
    );
  }

  if (disconnected) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface-0 p-4 text-linen-100">
        <Card className="w-full max-w-md border-surface-800 bg-surface-950 text-linen-100">
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-lg text-linen-50">You left the classroom</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-surface-400">
            <p>{session.lecture.title}</p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => navigate(backPath)}>
                <ArrowLeft className="mr-1.5 h-4 w-4" /> Back to Live Classes
              </Button>
              <Button type="button" size="sm" onClick={() => void joinClass()}>
                Rejoin class
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex h-screen min-h-0 flex-col bg-surface-0">
      <LiveKitRoom
        token={session.token}
        serverUrl={session.serverUrl}
        connect={true}
        audio={false}
        video={false}
        options={{
          adaptiveStream: true,
          dynacast: true,
          publishDefaults: {
            simulcast: true,
            videoEncoding: {
              maxBitrate: 900_000,
              maxFramerate: 24,
            },
          },
        }}
        data-lk-theme="default"
        className="flex min-h-0 flex-1 flex-col"
        onDisconnected={() => setDisconnected(true)}
        onError={(err) => toast.error(err.message || 'LiveKit connection error')}
      >
        <ClassroomToolbar
          lecture={session.lecture}
          isHost={session.isHost}
          backPath={backPath}
          onEndClass={handleEndClass}
          ending={ending}
        />
        <div className="min-h-0 flex-1 overflow-hidden">
          <VideoConference />
        </div>
      </LiveKitRoom>
    </div>
  );
}
