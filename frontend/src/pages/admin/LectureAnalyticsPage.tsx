import { useState, useEffect } from 'react';
import { Loader2, BookOpen, Calendar, CheckCircle, XCircle, BarChart3, Clock, Video } from 'lucide-react';
import toast from 'react-hot-toast';
import { DashboardHero, MetricLedgerStrip, SecondaryStatStrip } from '../../components/dashboard/DashboardPrimitives';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

interface Analytics {
  totalLectures: number;
  todayLectures: number;
  upcomingLectures: number;
  completedLectures: number;
  cancelledLectures: number;
  averageDuration: number;
  recordingsAvailable: number;
}

export default function LectureAnalyticsPage() {
  const [data, setData] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_BASE}/lectures/analytics`, { credentials: 'include' })
      .then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.error); setData(j.data); })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="h-7 w-7 animate-spin text-muted-foreground" /></div>;
  if (!data) return <p className="font-mono text-[12px] text-muted-foreground">Failed to load analytics.</p>;

  const completionRate = data.totalLectures > 0 ? Math.round((data.completedLectures / data.totalLectures) * 100) : 0;

  return (
    <div className="space-y-6">
      <DashboardHero
        eyebrow="Academic records · Lectures"
        title="Lecture analytics"
        description="Summary of scheduled, completed, cancelled, and archived lecture sessions."
      />

      <MetricLedgerStrip
        items={[
          { label: 'Total lectures', value: data.totalLectures, icon: BookOpen, hint: `${data.todayLectures} scheduled today` },
          { label: 'Completed', value: data.completedLectures, icon: CheckCircle, tone: 'emerald', hint: `${completionRate}% completion rate` },
          { label: 'Upcoming', value: data.upcomingLectures, icon: BarChart3, tone: 'brass', hint: 'Awaiting delivery' },
          { label: 'Cancelled', value: data.cancelledLectures, icon: XCircle, tone: data.cancelledLectures > 0 ? 'danger' : 'default', hint: 'Removed from docket' },
        ]}
      />

      <SecondaryStatStrip
        items={[
          { label: "Today's sessions", value: data.todayLectures },
          { label: 'Average duration', value: `${Math.round(data.averageDuration)} min` },
          { label: 'Recordings archived', value: data.recordingsAvailable, tone: 'emerald' },
        ]}
      />

      <div className="grid divide-y divide-border rounded-sm border border-border bg-card sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {[
          { label: 'Session cadence', value: data.todayLectures, note: 'Lectures running on today’s roster', icon: Calendar },
          { label: 'Typical length', value: `${Math.round(data.averageDuration)}m`, note: 'Mean duration per lecture entry', icon: Clock },
          { label: 'Media archive', value: data.recordingsAvailable, note: 'Recorded sessions ready for replay', icon: Video },
        ].map((item) => (
          <div key={item.label} className="space-y-2 p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="editorial-kicker text-muted-foreground">{item.label}</span>
              <item.icon className="h-3.5 w-3.5 text-brass" />
            </div>
            <p className="font-display text-[30px] font-medium leading-none tabular-nums text-foreground">{item.value}</p>
            <p className="text-[12.5px] text-muted-foreground">{item.note}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
