import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

interface Batch {
  id: string; name: string; description?: string; startDate?: string; endDate?: string;
  course?: { name: string }; status: string;
}

export default function AssignedBatches() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_BASE}/teachers/profile`, { credentials: 'include' })
      .then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.error); setBatches(j.data.batches.map((b: any) => b.batch)); })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">My Batches</h1>
      {batches.length === 0 ? (
        <Card><CardContent className="py-8 text-center text-muted-foreground">No batches assigned</CardContent></Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {batches.map((b) => (
            <Card key={b.id}>
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="min-w-0 text-base sm:text-lg">{b.name}</CardTitle>
                  <Badge className="shrink-0" variant={b.status === 'ACTIVE' ? 'success' : 'secondary'}>{b.status}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {b.course && <div className="flex flex-wrap justify-between gap-2"><span className="text-muted-foreground">Course</span><span className="text-right">{b.course.name}</span></div>}
                {b.description && <div><span className="text-muted-foreground">{b.description}</span></div>}
                {b.startDate && <div className="flex flex-wrap justify-between gap-2"><span className="text-muted-foreground">Start</span><span>{new Date(b.startDate).toLocaleDateString()}</span></div>}
                {b.endDate && <div className="flex flex-wrap justify-between gap-2"><span className="text-muted-foreground">End</span><span>{new Date(b.endDate).toLocaleDateString()}</span></div>}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
