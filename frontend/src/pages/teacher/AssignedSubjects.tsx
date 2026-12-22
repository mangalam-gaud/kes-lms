import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import toast from 'react-hot-toast';
import PageLoader from '@/components/common/PageLoader';
import { DashboardHero, ChartEmpty } from '@/components/dashboard/DashboardPrimitives';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

interface Subject {
  id: string; name: string; code: string; credits?: number;
  course?: { name: string }; semester?: { name: string };
}

export default function AssignedSubjects() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_BASE}/teachers/profile`, { credentials: 'include' })
      .then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.error); setSubjects(j.data.subjects.map((s: any) => s.subject)); })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader message="Loading assigned subjects..." />;

  return (
    <div className="space-y-6">
      <DashboardHero
        eyebrow="Curriculum assignment"
        title="My Subjects"
        description="Papers and courses assigned under your faculty appointment."
      />

      {subjects.length === 0 ? (
        <ChartEmpty text="No subjects assigned." />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {subjects.map((s) => (
            <Card key={s.id} className="flex flex-col border-t-2 border-t-primary/75">
              <CardHeader className="border-b border-border pb-4">
                <div className="flex items-start justify-between gap-3">
                  <CardTitle className="min-w-0 text-[18px] leading-snug">{s.name}</CardTitle>
                  <Badge variant="outline" className="shrink-0 font-mono">
                    {s.code}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="pt-3 text-[13px]">
                <dl className="divide-y divide-border/70">
                  {s.credits && (
                    <div className="flex items-center justify-between gap-3 py-2">
                      <dt className="font-mono text-[11px] uppercase tracking-[0.06em] text-muted-foreground">Credits</dt>
                      <dd className="font-mono font-medium text-foreground tabular-nums">{s.credits}</dd>
                    </div>
                  )}
                  {s.course && (
                    <div className="flex items-center justify-between gap-3 py-2">
                      <dt className="font-mono text-[11px] uppercase tracking-[0.06em] text-muted-foreground">Course</dt>
                      <dd className="text-right font-medium text-foreground">{s.course.name}</dd>
                    </div>
                  )}
                  {s.semester && (
                    <div className="flex items-center justify-between gap-3 py-2">
                      <dt className="font-mono text-[11px] uppercase tracking-[0.06em] text-muted-foreground">Semester</dt>
                      <dd className="text-right text-foreground">{s.semester.name}</dd>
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
