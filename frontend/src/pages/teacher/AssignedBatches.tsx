import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Calendar, BookOpen } from 'lucide-react';
import toast from 'react-hot-toast';
import PageLoader from '@/components/common/PageLoader';
import { DashboardHero, ChartEmpty } from '@/components/dashboard/DashboardPrimitives';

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

  if (loading) return <PageLoader message="Loading assigned batches..." />;

  return (
    <div className="space-y-6">
      <DashboardHero
        eyebrow="Faculty allocation"
        title="My Batches"
        description="Student cohorts currently assigned to your teaching roster."
      />

      {batches.length === 0 ? (
        <ChartEmpty text="No batches assigned." />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {batches.map((b, idx) => (
            <Card key={b.id} className="flex flex-col border-t-2 border-t-brass/70">
              <CardHeader className="border-b border-border pb-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <span className="editorial-kicker text-brass">
                      Cohort {String(idx + 1).padStart(2, '0')}
                    </span>
                    <CardTitle className="min-w-0 text-[18px] leading-snug">{b.name}</CardTitle>
                  </div>
                  <Badge className="shrink-0" variant={b.status === 'ACTIVE' ? 'success' : 'secondary'}>
                    {b.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="flex-1 space-y-3 pt-4 text-[13px]">
                {b.description && (
                  <p className="leading-relaxed text-muted-foreground">{b.description}</p>
                )}
                <dl className="divide-y divide-border/70 border-t border-border/70 pt-1">
                  {b.course && (
                    <div className="flex items-center justify-between gap-3 py-2">
                      <dt className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
                        <BookOpen className="h-3.5 w-3.5 text-brass/80" />
                        <span>Course</span>
                      </dt>
                      <dd className="text-right font-medium text-foreground">{b.course.name}</dd>
                    </div>
                  )}
                  {b.startDate && (
                    <div className="flex items-center justify-between gap-3 py-2">
                      <dt className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
                        <Calendar className="h-3.5 w-3.5 text-brass/80" />
                        <span>Start</span>
                      </dt>
                      <dd className="font-mono text-[12px] text-foreground tabular-nums">
                        {new Date(b.startDate).toLocaleDateString()}
                      </dd>
                    </div>
                  )}
                  {b.endDate && (
                    <div className="flex items-center justify-between gap-3 py-2">
                      <dt className="font-mono text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
                        End
                      </dt>
                      <dd className="font-mono text-[12px] text-foreground tabular-nums">
                        {new Date(b.endDate).toLocaleDateString()}
                      </dd>
                    </div>
                  )}
                </dl>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
