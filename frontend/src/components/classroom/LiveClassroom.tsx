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
  ServerCrash,
  Square,
  Users,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';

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

interface JoinLecture {
  id: string;
  title: string;
  status: string;
  joinCode?: string | null;
  startedAt?: string | null;
  subject: { name: string; code: string };
  batch: { name: string };
  teacher: { firstName: string; lastName: string };
}

interface TokenPayload {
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
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 bg-zinc-950 px-3 py-2.5 text-zinc-100 sm:px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => navigate(backPath)}
            className="h-8 shrink-0 px-2 text-zinc-300 hover:bg-zinc-800 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4 sm:mr-1" />
            <span className="hidden sm:inline">Back</span>
          </Button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-sm font-semibold text-white sm:text-base">{lecture.title}</h1>
              <Badge className="shrink-0 bg-emerald-600 px-1.5 py-0 text-[10px] font-semibold uppercase tracking-wide text-white">
                <Radio className="mr-1 h-2.5 w-2.5 animate-pulse" />
                Live
              </Badge>
            </div>
            <p className="truncate text-xs text-zinc-400">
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
              className="hidden h-8 border-zinc-700 bg-zinc-900 px-2.5 font-mono text-xs text-zinc-200 hover:bg-zinc-800 hover:text-white md:inline-flex"
            >
              {copied ? <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-400" /> : <Copy className="mr-1.5 h-3.5 w-3.5" />}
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
                  ? 'h-8 bg-amber-500 text-zinc-950 hover:bg-amber-400'
                  : 'h-8 border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800 hover:text-white'
              }
            >
              <Hand className="h-3.5 w-3.5 sm:mr-1.5" />
              <span className="hidden sm:inline">{handRaised ? 'Lower Hand' : 'Raise Hand'}</span>
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setDrawerOpen((open) => !open)}
            className="relative h-8 border-zinc-700 bg-zinc-900 px-2.5 text-zinc-200 hover:bg-zinc-800 hover:text-white"
          >
            <Users className="mr-1.5 h-3.5 w-3.5" />
            <span className="text-xs">{participants.length}</span>
            {isHost && raisedCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-zinc-950">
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
              <span className="hidden sm:inline">End Class</span>
            </Button>
          )}
        </div>
      </header>

      {confirmEnd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <Card className="w-full max-w-sm border-zinc-800 bg-zinc-950 text-zinc-100">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">End this live class?</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-zinc-400">
                All participants will be disconnected and the lecture will be marked as completed.
              </p>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setConfirmEnd(false)}
                  className="border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800"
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
                  End Class
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {drawerOpen && (
        <aside className="fixed inset-y-0 right-0 z-40 flex w-full max-w-xs flex-col border-l border-zinc-800 bg-zinc-950/95 text-zinc-100 shadow-2xl backdrop-blur">
          <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
            <div>
              <h2 className="text-sm font-semibold">Participants ({participants.length})</h2>
              {isHost && (
                <p className="text-xs text-zinc-400">Manage student mic & camera access</p>
              )}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setDrawerOpen(false)}
              className="h-8 w-8 p-0 text-zinc-400 hover:bg-zinc-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </Button>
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
                  className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-900/70 px-3 py-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-medium text-white">
                        {name} {isSelf ? '(You)' : ''}
                      </span>
                      {isRaised && <Hand className="h-3.5 w-3.5 shrink-0 text-amber-400" />}
                    </div>
                    <p className="text-[11px] uppercase tracking-wide text-zinc-400">{pRole}</p>
                  </div>

                  {isHost && !isSelf && pRole === 'STUDENT' && (
                    <Button
                      type="button"
                      size="sm"
                      variant={canSpeak ? 'outline' : 'default'}
                      disabled={updatingId === p.identity}
                      onClick={() => toggleSpeakerPermission(p.identity, !canSpeak, name)}
                      className={
                        canSpeak
                          ? 'h-7 shrink-0 border-emerald-700/70 bg-emerald-950/60 px-2 text-xs text-emerald-300 hover:bg-emerald-900/60'
                          : 'h-7 shrink-0 bg-zinc-800 px-2 text-xs text-zinc-100 hover:bg-zinc-700'
                      }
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
  const [session, setSession] = useState<TokenPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [unconfigured, setUnconfigured] = useState(false);
  const [disconnected, setDisconnected] = useState(false);
  const [ending, setEnding] = useState(false);

  const joinClass = useCallback(async () => {
    setLoading(true);
    setError(null);
    setUnconfigured(false);
    setDisconnected(false);

    try {
      const res = await fetch(`${API_BASE}/livekit/lectures/${encodeURIComponent(lectureId)}/token`, {
        method: 'POST',
        credentials: 'include',
        headers: getCsrfHeaders(),
      });
      const json = await res.json();

      if (res.status === 503) {
        setUnconfigured(true);
        setError(json.message || json.error || 'LiveKit is not configured yet.');
        return;
      }

      if (!res.ok) {
        throw new Error(json.message || json.error || 'Could not join classroom');
      }

      setSession(json.data as TokenPayload);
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
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-zinc-950 text-zinc-100">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
        <p className="text-sm text-zinc-300">Connecting to live classroom...</p>
      </div>
    );
  }

  if (unconfigured) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 p-4 text-zinc-100">
        <Card className="w-full max-w-lg border-amber-500/40 bg-zinc-900 text-zinc-100">
          <CardHeader className="pb-3">
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/15 text-amber-400">
              <ServerCrash className="h-5 w-5" />
            </div>
            <CardTitle className="text-lg">LiveKit server not configured</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-zinc-300">
            <p>
              The live classroom is ready to use. Add these three environment variables to{' '}
              <code className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-xs text-amber-300">backend/.env</code>{' '}
              and restart the server to start streaming:
            </p>
            <pre className="overflow-x-auto rounded-lg border border-zinc-800 bg-zinc-950 p-3 font-mono text-xs text-emerald-300">
{`LIVEKIT_URL=wss://your-project.livekit.cloud
LIVEKIT_API_KEY=your_api_key
LIVEKIT_API_SECRET=your_api_secret`}
            </pre>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button type="button" variant="outline" size="sm" onClick={() => navigate(backPath)}>
                <ArrowLeft className="mr-1.5 h-4 w-4" /> Back to Live Classes
              </Button>
              <Button type="button" size="sm" onClick={() => void joinClass()}>
                <RefreshCw className="mr-1.5 h-4 w-4" /> Check Again
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error || !session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 p-4 text-zinc-100">
        <Card className="w-full max-w-md border-zinc-800 bg-zinc-900 text-zinc-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Unable to join class</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-zinc-300">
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

  if (disconnected) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 p-4 text-zinc-100">
        <Card className="w-full max-w-md border-zinc-800 bg-zinc-900 text-zinc-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">You left the classroom</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-zinc-300">
            <p className="text-zinc-400">{session.lecture.title}</p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => navigate(backPath)}>
                <ArrowLeft className="mr-1.5 h-4 w-4" /> Back to Live Classes
              </Button>
              <Button type="button" size="sm" onClick={() => void joinClass()}>
                Rejoin Class
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex h-screen min-h-0 flex-col bg-zinc-950">
      <LiveKitRoom
        token={session.token}
        serverUrl={session.serverUrl}
        connect={true}
        audio={false}
        video={false}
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
