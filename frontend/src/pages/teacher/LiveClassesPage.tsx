import { useState, useEffect } from 'react';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Loader2, Square, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

interface Lecture {
  id: string; title: string; status: string; scheduledAt: string; joinCode?: string;
  subject: { name: string; code: string };
  batch: { name: string };
}

export default function LiveClassesPage() {
  const [lectures, setLectures] = useState<Lecture[]>([]);
  const [loading, setLoading] = useState(true);

  function fetchData() {
    setLoading(true);
    const params = new URLSearchParams({ status: 'LIVE', limit: '50' });
    fetch(`${API_BASE}/lectures?${params.toString()}`, { credentials: 'include' })
      .then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.error); setLectures(j.data || []); })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => { fetchData(); const iv = setInterval(fetchData, 30000); return () => clearInterval(iv); }, []);

  async function endClass(id: string) {
    try { await fetch(`${API_BASE}/lectures/${id}/end`, { method: 'POST', credentials: 'include' }); toast.success('Class ended'); fetchData(); }
    catch (err: any) { toast.error(err.message); }
  }

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Live Classes</h1>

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
                  <p><span className="text-muted-foreground">Batch:</span> {l.batch.name}</p>
                  {l.joinCode && <p><span className="text-muted-foreground">Join Code:</span> <span className="font-mono">{l.joinCode}</span></p>}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="destructive" onClick={() => endClass(l.id)}>
                    <Square className="mr-1 h-4 w-4" /> End Class
                  </Button>
                  <Button size="sm" variant="outline" disabled>
                    <ExternalLink className="mr-1 h-4 w-4" /> Join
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
