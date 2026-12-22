import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Loader2, Video, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

interface Lecture {
  id: string; title: string; status: string; scheduledAt: string; joinCode?: string;
  subject: { name: string; code: string };
  teacher: { firstName: string; lastName: string };
  batch: { name: string };
}

export default function LiveClassesPage() {
  const [lectures, setLectures] = useState<Lecture[]>([]);
  const [loading, setLoading] = useState(true);
  const [livekitConfigured, setLivekitConfigured] = useState<boolean | null>(null);

  useEffect(() => {
    const params = new URLSearchParams({ status: 'LIVE', limit: '50' });
    fetch(`${API_BASE}/lectures?${params.toString()}`, { credentials: 'include' })
      .then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.error); setLectures(j.data || []); })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));

    fetch(`${API_BASE}/livekit/status`, { credentials: 'include' })
      .then(async (r) => {
        if (!r.ok) return;
        const j = await r.json();
        setLivekitConfigured(Boolean(j.data?.configured));
      })
      .catch(() => {});
  }, []);

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Live Classes</h1>

      {livekitConfigured === false && (
        <div className="flex items-start gap-3 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3.5 text-sm text-amber-900 dark:text-amber-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>Live classroom streaming is currently being configured by your administrator.</p>
        </div>
      )}

      {lectures.length === 0 ? (
        <p className="text-muted-foreground">No live classes currently.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {lectures.map((l) => (
            <Card key={l.id} className="border-green-500/50">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="min-w-0 text-base sm:text-lg">{l.title}</CardTitle>
                  <Badge className="shrink-0 bg-green-500 animate-pulse">LIVE</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-1 text-sm mb-4">
                  <p><span className="text-muted-foreground">Subject:</span> {l.subject.name} ({l.subject.code})</p>
                  <p><span className="text-muted-foreground">Teacher:</span> {l.teacher.firstName} {l.teacher.lastName}</p>
                  <p><span className="text-muted-foreground">Batch:</span> {l.batch.name}</p>
                  {l.joinCode && <p><span className="text-muted-foreground">Join Code:</span> <span className="font-mono">{l.joinCode}</span></p>}
                </div>
                <Button size="sm" asChild>
                  <Link to={`/student/live/${l.id}`}>
                    <Video className="mr-1.5 h-4 w-4" /> Join Class
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
