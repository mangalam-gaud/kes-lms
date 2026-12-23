import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import WebRtcClassroom, { type WebRtcSessionPayload } from './WebRtcClassroom';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

function getCsrfHeaders(): Record<string, string> {
  const match = document.cookie.match(/(?:^|;\s*)csrf-token=([^;]*)/);
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (match && match[1]) {
    headers['X-CSRF-Token'] = decodeURIComponent(match[1]);
  }
  return headers;
}

interface LiveClassroomProps {
  lectureId: string;
  backPath: string;
}

export default function LiveClassroom({ lectureId, backPath }: LiveClassroomProps) {
  const navigate = useNavigate();
  const [session, setSession] = useState<WebRtcSessionPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [ending, setEnding] = useState(false);

  const joinClass = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`${API_BASE}/classroom/lectures/${encodeURIComponent(lectureId)}/token`, {
        method: 'POST',
        credentials: 'include',
        headers: getCsrfHeaders(),
      });
      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.message || json.error || 'Could not join classroom');
      }

      setSession(json.data as WebRtcSessionPayload);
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
