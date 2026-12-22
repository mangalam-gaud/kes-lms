import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { BookOpen, Users, Calendar } from 'lucide-react';
import toast from 'react-hot-toast';
import PageLoader from '@/components/common/PageLoader';
import { DashboardHero, ChartEmpty } from '@/components/dashboard/DashboardPrimitives';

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

  if (loading) return <PageLoader message="Loading batches..." />;

  return (
    <div className="space-y-6">
      <DashboardHero
        eyebrow="Cohort ledger"
        title="Batches"
        description="Enrolled cohorts, programme assignments, and subject counts."
      />

      {batches.length === 0 ? (
        <ChartEmpty text="No batches assigned to you." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {batches.map((b) => (
            <Card key={b.id} className="flex flex-col border-t-2 border-t-primary/70">
              <CardHeader className="border-b border-border pb-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-brass">{b.code}</p>
                    <CardTitle className="min-w-0 text-[18px] leading-snug">{b.name}</CardTitle>
                  </div>
                  <Badge className="shrink-0" variant={statusBadge[b.status] || 'default'}>
                    {b.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="flex-1 pt-4 text-[13px]">
                <dl className="space-y-2.5">
                  {b.course && (
                    <div className="flex items-center gap-2.5 text-foreground">
                      <BookOpen className="h-3.5 w-3.5 shrink-0 text-brass/80" />
                      <span className="truncate">{b.course.name}</span>
                    </div>
                  )}
                  {b.semester && (
                    <div className="flex items-center gap-2.5 text-muted-foreground">
                      <Calendar className="h-3.5 w-3.5 shrink-0 text-brass/80" />
                      <span className="truncate">{b.semester.name}</span>
                    </div>
                  )}
                </dl>
                <div className="mt-4 grid grid-cols-2 divide-x divide-border border-t border-border pt-3 text-center">
                  <div className="flex items-center justify-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="font-mono text-[12.5px] font-medium text-foreground tabular-nums">
                      {b.students?.length || 0}
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-muted-foreground">
                      Students
                    </span>
                  </div>
                  <div className="flex items-center justify-center gap-1.5">
                    <BookOpen className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="font-mono text-[12.5px] font-medium text-foreground tabular-nums">
                      {b.subjects?.length || 0}
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-muted-foreground">
                      Subjects
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
