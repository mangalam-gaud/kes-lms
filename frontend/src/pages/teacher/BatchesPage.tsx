import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Loader2, BookOpen, Users, Calendar } from 'lucide-react';
import toast from 'react-hot-toast';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

interface Batch {
  id: string; name: string; code: string; status: string;
  course?: { name: string }; semester?: { name: string };
  students?: any[]; subjects?: any[];
}

const statusBadge: Record<string, 'success' | 'secondary' | 'default' | 'outline'> = {
  UPCOMING: 'secondary', ACTIVE: 'success', COMPLETED: 'default', ARCHIVED: 'outline',
};

export default function BatchesPage() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_BASE}/batches?limit=100`, { credentials: 'include' })
      .then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.error); setBatches(j.data || []); })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Batches</h1>
      {batches.length === 0 ? (
        <p className="text-muted-foreground">No batches assigned to you.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {batches.map((b) => (
            <Card key={b.id}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="min-w-0 text-base sm:text-lg">{b.name}</CardTitle>
                  <Badge className="shrink-0" variant={statusBadge[b.status] || 'default'}>{b.status}</Badge>
                </div>
                <p className="text-sm text-muted-foreground">{b.code}</p>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  {b.course && <div className="flex items-center gap-2"><BookOpen className="h-4 w-4 text-muted-foreground" />{b.course.name}</div>}
                  {b.semester && <div className="flex items-center gap-2"><Calendar className="h-4 w-4 text-muted-foreground" />{b.semester.name}</div>}
                  <div className="flex items-center gap-2"><Users className="h-4 w-4 text-muted-foreground" />{b.students?.length || 0} Students</div>
                  <div className="flex items-center gap-2"><BookOpen className="h-4 w-4 text-muted-foreground" />{b.subjects?.length || 0} Subjects</div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
