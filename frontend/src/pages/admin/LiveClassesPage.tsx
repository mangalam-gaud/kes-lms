import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Loader2, Square, Video, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

function getCsrfHeaders(): Record<string, string> {
  const match = document.cookie.match(/(?:^|;\s*)csrf-token=([^;]*)/);
  return match && match[1] ? { 'X-CSRF-Token': decodeURIComponent(match[1]) } : {};
}

interface Lecture {
  id: string; title: string; status: string; scheduledAt: string; joinCode?: string;
  subject: { name: string; code: string };
  teacher: { firstName: string; lastName: string };
  batch: { name: string };
}

export default function LiveClassesPage() {
  const [liveLectures, setLiveLectures] = useState<Lecture[]>([]);
  const [loading, setLoading] = useState(true);
  const [livekitConfigured, setLivekitConfigured] = useState<boolean | null>(null);

  function fetchLive() {
    setLoading(true);
    fetch(`${API_BASE}/lectures?status=LIVE&limit=50`, { credentials: 'include' })
      .then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.error); setLiveLectures(j.data || []); })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    fetchLive();
    fetch(`${API_BASE}/livekit/status`, { credentials: 'include' })
      .then(async (r) => {
        if (!r.ok) return;
        const j = await r.json();
        setLivekitConfigured(Boolean(j.data?.configured));
      })
      .catch(() => {});
    const iv = setInterval(fetchLive, 30000);
    return () => clearInterval(iv);
  }, []);

  async function endClass(id: string) {
    try {
      const res = await fetch(`${API_BASE}/lectures/${id}/end`, {
        method: 'POST',
        credentials: 'include',
        headers: getCsrfHeaders(),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || json.error || 'Failed to end class');
      toast.success('Class ended');
      fetchLive();
    } catch (err: any) { toast.error(err.message); }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Live Classes</h1>

      {livekitConfigured === false && (
        <div className="flex items-start gap-3 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3.5 text-sm text-amber-900 dark:text-amber-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Live video streaming is not connected yet. Set{' '}
            <code className="rounded bg-black/10 px-1 py-0.5 font-mono text-xs dark:bg-white/10">LIVEKIT_URL</code>,{' '}
            <code className="rounded bg-black/10 px-1 py-0.5 font-mono text-xs dark:bg-white/10">LIVEKIT_API_KEY</code>, and{' '}
            <code className="rounded bg-black/10 px-1 py-0.5 font-mono text-xs dark:bg-white/10">LIVEKIT_API_SECRET</code>{' '}
            in <code className="font-mono text-xs">backend/.env</code> to enable classroom rooms.
          </p>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin" /></div>
      ) : liveLectures.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">No live classes currently</CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {liveLectures.map((l) => (
            <Card key={l.id} className="border-green-500/50">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="min-w-0 text-base sm:text-lg">{l.title}</CardTitle>
                  <Badge className="shrink-0 bg-green-500 animate-pulse">LIVE</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-1 text-sm mb-4">
                  <p><span className="text-muted-foreground">Subject:</span> {l.subject.name}</p>
                  <p><span className="text-muted-foreground">Teacher:</span> {l.teacher.firstName} {l.teacher.lastName}</p>
                  <p><span className="text-muted-foreground">Batch:</span> {l.batch.name}</p>
                  {l.joinCode && <p><span className="text-muted-foreground">Join Code:</span> <span className="font-mono">{l.joinCode}</span></p>}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" asChild>
                    <Link to={`/admin/live-classes/${l.id}`}>
                      <Video className="mr-1.5 h-4 w-4" /> Join Class
                    </Link>
                  </Button>
                  <Button size="sm" variant="destructive" onClick={() => endClass(l.id)}>
                    <Square className="mr-1 h-4 w-4" /> End Class
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
