import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Users, Calendar, Clock } from 'lucide-react';
import toast from 'react-hot-toast';
import PageLoader from '@/components/common/PageLoader';
import {
  DashboardHero,
  MetricLedgerStrip,
  PanelCard,
} from '@/components/dashboard/DashboardPrimitives';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

interface WorkloadData {
  subjectCount: number;
  batchCount: number;
  todayLectures: number;
  upcomingLectures: number;
}

export default function Workload() {
  const [workload, setWorkload] = useState<WorkloadData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_BASE}/teachers/profile`, { credentials: 'include' })
      .then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.error); return j.data; })
      .then(async (profile) => {
        const res = await fetch(`${API_BASE}/teachers/${profile.id}/workload`, { credentials: 'include' });
        const j = await res.json();
        if (!res.ok) throw new Error(j.error);
        setWorkload(j.data);
      })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader message="Loading workload summary..." />;
  if (!workload) return <p className="py-12 text-center font-mono text-xs text-muted-foreground">No data available</p>;

  return (
    <div className="space-y-6">
      <DashboardHero
        eyebrow="Teaching load"
        title="Workload Summary"
        description="Current distribution of assigned subjects, student cohorts, and scheduled lectures."
      />

      <MetricLedgerStrip
        items={[
          { label: 'Assigned Subjects', value: workload.subjectCount, icon: BookOpen, tone: 'default' },
          { label: 'Assigned Batches', value: workload.batchCount, icon: Users, tone: 'emerald' },
          { label: "Today's Classes", value: workload.todayLectures, icon: Calendar, tone: workload.todayLectures > 0 ? 'emerald' : 'default' },
          { label: 'Upcoming Classes', value: workload.upcomingLectures, icon: Clock, tone: 'brass' },
        ]}
      />

      <PanelCard
        title="Related Registers"
        subtitle="Inspect the underlying assignments and weekly timetable."
      >
        <div className="grid divide-y divide-border border-y border-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {[
            { label: 'My Subjects', desc: 'Codes, credits, and semesters', to: '/teacher/my-subjects' },
            { label: 'My Batches', desc: 'Active assigned cohorts', to: '/teacher/my-batches' },
            { label: 'My Timetable', desc: 'Weekly teaching schedule', to: '/teacher/timetable' },
          ].map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="group flex items-center justify-between gap-3 p-4 transition-colors hover:bg-secondary/60"
            >
              <div className="min-w-0">
                <p className="font-display text-[16px] font-medium text-foreground">{link.label}</p>
                <p className="text-[12px] text-muted-foreground">{link.desc}</p>
              </div>
              <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
            </Link>
          ))}
        </div>
      </PanelCard>
    </div>
  );
}
