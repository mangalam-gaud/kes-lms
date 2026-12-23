import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  Layers,
  Calendar,
  Users,
  ClipboardCheck,
  FileText,
  Upload,
  Video,
  MessageSquare,
  RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Badge } from '@/components/ui/badge';
import PageLoader from '@/components/common/PageLoader';
import {
  CHART_AXIS_TICK,
  CHART_GRID_STROKE,
  CHART_PALETTE,
  CHART_SERIES,
  CHART_TOOLTIP_ITEM_STYLE,
  CHART_TOOLTIP_LABEL_STYLE,
  CHART_TOOLTIP_STYLE,
  ChartEmpty,
  DashboardErrorState,
  DashboardHero,
  MetricLedgerStrip,
  PanelCard,
  QuickActionStrip,
  SecondaryStatStrip,
} from '@/components/dashboard/DashboardPrimitives';
import { formatDate } from '@/lib/utils';

const API_BASE = '/api/v1/dashboard';

function getCsrfToken() {
  const match = document.cookie.match(/(?:^|;\s*)csrf-token=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : undefined;
}

async function fetchApi(path: string, options?: RequestInit) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = getCsrfToken();
  if (token) headers['X-CSRF-Token'] = token;

  let lastError: Error | null = null;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await fetch(`${API_BASE}${path}`, { credentials: 'include', headers, ...options });
      const raw = await res.text();
      let json: { success?: boolean; message?: string; data?: DashboardData } | null = null;
      if (raw) {
        try {
          json = JSON.parse(raw);
        } catch {
          json = null;
        }
      }
      if (!res.ok) {
        if (res.status >= 500 && attempt === 1) {
          await new Promise((r) => setTimeout(r, 800));
          continue;
        }
        const safeMessage =
          res.status >= 500
            ? 'Unable to load your faculty workspace right now. Please try again.'
            : json?.message || 'Unable to load faculty metrics.';
        throw new Error(safeMessage);
      }
      if (!json) {
        throw new Error('Unable to load your faculty workspace right now. Please try again.');
      }
      return json;
    } catch (err) {
      lastError =
        err instanceof Error
          ? err
          : new Error('Unable to load your faculty workspace right now. Please try again.');
      if (attempt === 1 && err instanceof TypeError) {
        await new Promise((r) => setTimeout(r, 800));
        continue;
      }
      throw lastError;
    }
  }
  throw lastError || new Error('Unable to load your faculty workspace right now. Please try again.');
}

interface TeacherKPIs {
  assignedSubjects: number;
  assignedBatches: number;
  todayClasses: number;
  upcomingClasses: number;
  averageAttendance: number;
  pendingAssignmentReviews: number;
  upcomingExams: number;
  averageStudentScore: number;
  totalResourcesUploaded: number;
  aiUsageCount: number;
}

interface TeacherWidgets {
  todaySchedule: { title: string; time: string; batch: string }[];
  attendanceTrends: { date: string; present: number; absent: number }[];
  assignmentStats: { total: number; submitted: number; pending: number; late: number };
  examStats: { total: number; averageScore: number; passCount: number; failCount: number };
  studentPerformance: { studentName: string; averageScore: number }[];
  recentNotices: { title: string; date: string }[];
  upcomingDeadlines: { type: string; title: string; dueDate: string }[];
  resourceAnalytics: { total: number; byType: { type: string; count: number }[] };
}

interface DashboardData {
  kpis: TeacherKPIs;
  widgets: TeacherWidgets;
}

export default function TeacherDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async (forceRefresh = false) => {
    setLoading(true);
    setError(null);
    try {
      const json = await fetchApi(forceRefresh ? '/teacher?refresh=true' : '/teacher');
      if (json.success && json.data) {
        setData(json.data);
      } else {
        setError('Unable to load faculty metrics.');
      }
    } catch (e: unknown) {
      const message =
        e instanceof Error
          ? e.message
          : 'Unable to load your faculty workspace right now. Please try again.';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  if (loading) return <PageLoader message="Loading faculty workspace..." />;
  if (error || !data) {
    return (
      <DashboardErrorState
        message={error || 'Unable to load your faculty workspace right now. Please try again.'}
        onRetry={() => void loadDashboard(true)}
      />
    );
  }

  const { kpis, widgets } = data;

  const assignmentPieData = [
    { name: 'Submitted', value: widgets.assignmentStats.submitted },
    { name: 'Pending', value: widgets.assignmentStats.pending },
    { name: 'Late', value: widgets.assignmentStats.late },
  ].filter((d) => d.value > 0);

  const resourcePieData = widgets.resourceAnalytics.byType.filter((d) => d.count > 0);

  return (
    <div className="space-y-6">
      <DashboardHero
        eyebrow="Faculty overview"
        title="Teaching overview"
        description="Today's lecture ledger, attendance tracking, pending submission reviews, and batch performance."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void loadDashboard(true)}
              className="inline-flex h-9 items-center gap-2 rounded-sm border border-foreground/20 bg-card px-3.5 text-[13px] font-medium text-foreground transition-colors hover:border-foreground/40 hover:bg-secondary/70"
            >
              <RefreshCw className="h-3.5 w-3.5 text-brass" />
              <span>Refresh</span>
            </button>
            <Link
              to="/teacher/attendance"
              className="inline-flex h-9 items-center gap-2 rounded-sm border border-primary bg-primary px-4 text-[13px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              <ClipboardCheck className="h-3.5 w-3.5" />
              <span>Mark attendance</span>
            </Link>
          </div>
        }
      />

      <MetricLedgerStrip
        items={[
          {
            label: 'Assigned batches',
            value: kpis.assignedBatches,
            icon: Layers,
            hint: `${kpis.assignedSubjects} subjects assigned`,
          },
          {
            label: "Today's classes",
            value: kpis.todayClasses,
            icon: Calendar,
            tone: kpis.todayClasses > 0 ? 'emerald' : 'default',
            hint: `${kpis.upcomingClasses} upcoming`,
          },
          {
            label: 'Pending reviews',
            value: kpis.pendingAssignmentReviews,
            icon: ClipboardCheck,
            tone: kpis.pendingAssignmentReviews > 0 ? 'warning' : 'emerald',
            hint: kpis.pendingAssignmentReviews > 0 ? 'Ready for grading' : 'All caught up',
          },
          {
            label: 'Average attendance',
            value: `${kpis.averageAttendance}%`,
            icon: Users,
            tone: kpis.averageAttendance >= 75 ? 'emerald' : 'warning',
            hint: kpis.averageAttendance >= 75 ? 'Meeting target' : 'Below 75% target',
          },
        ]}
      />

      <SecondaryStatStrip
        items={[
          { label: 'Subjects', value: kpis.assignedSubjects },
          { label: 'Upcoming exams', value: kpis.upcomingExams },
          { label: 'Avg score', value: `${kpis.averageStudentScore}%` },
          { label: 'Resources', value: kpis.totalResourcesUploaded },
          { label: 'Evaluated exams', value: widgets.examStats.total },
        ]}
      />

      <QuickActionStrip
        items={[
          {
            title: 'Live classes',
            description: "Host or join today's session",
            to: '/teacher/live',
            icon: Video,
          },
          {
            title: 'Assignments',
            description: `${kpis.pendingAssignmentReviews} pending reviews`,
            to: '/teacher/assignments',
            icon: FileText,
          },
          {
            title: 'Upload resources',
            description: 'Share notes & lab manuals',
            to: '/teacher/resources',
            icon: Upload,
          },
          {
            title: 'Student chat',
            description: 'Reply to batch threads',
            to: '/teacher/chat',
            icon: MessageSquare,
          },
        ]}
      />

      <div className="grid gap-5 lg:grid-cols-12">
        <PanelCard
          title="Today's Schedule"
          subtitle="Assigned lecture ledger"
          actionLabel="Timetable"
          actionTo="/teacher/timetable"
          className="lg:col-span-5"
        >
          {widgets.todaySchedule.length === 0 ? (
            <ChartEmpty text="No classes scheduled for today." />
          ) : (
            <div className="divide-y divide-border">
              {widgets.todaySchedule.map((s, i) => (
                <div key={`${s.title}-${i}`} className="flex items-start gap-3.5 py-3.5 first:pt-1 last:pb-1">
                  <span className="mt-0.5 shrink-0 font-mono text-[11px] font-medium text-brass tabular-nums">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-[15.5px] font-medium leading-snug text-foreground">
                      {s.title}
                    </p>
                    <p className="mt-0.5 truncate text-[12px] text-muted-foreground">{s.batch}</p>
                  </div>
                  <span className="shrink-0 rounded-sm border border-border bg-secondary/60 px-2 py-0.5 font-mono text-[11px] font-medium text-foreground tabular-nums">
                    {s.time}
                  </span>
                </div>
              ))}
            </div>
          )}
        </PanelCard>

        <PanelCard
          title="Attendance Trends"
          subtitle="Recent sessions across assigned batches"
          actionLabel="Open"
          actionTo="/teacher/attendance"
          className="lg:col-span-7"
        >
          {widgets.attendanceTrends.length === 0 ? (
            <ChartEmpty text="No attendance history yet." />
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-5 border-b border-border/70 pb-2.5 font-mono text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">
                <span className="inline-flex items-center gap-2">
                  <span className="inline-block h-0.5 w-4 bg-primary" aria-hidden="true" />
                  Present
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="inline-block h-0.5 w-4 bg-destructive" aria-hidden="true" />
                  Absent
                </span>
              </div>
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={widgets.attendanceTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_STROKE} vertical={false} />
                  <XAxis dataKey="date" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} minTickGap={18} />
                  <YAxis tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} width={30} />
                  <Tooltip
                    contentStyle={CHART_TOOLTIP_STYLE}
                    itemStyle={CHART_TOOLTIP_ITEM_STYLE}
                    labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                  />
                  <Line
                    type="monotone"
                    dataKey="present"
                    stroke={CHART_PALETTE.cobalt}
                    strokeWidth={2}
                    dot={{ r: 2.5, strokeWidth: 0, fill: CHART_PALETTE.cobalt }}
                    activeDot={{ r: 4 }}
                    name="Present"
                  />
                  <Line
                    type="monotone"
                    dataKey="absent"
                    stroke={CHART_PALETTE.vermilion}
                    strokeWidth={2}
                    dot={{ r: 2.5, strokeWidth: 0, fill: CHART_PALETTE.vermilion }}
                    activeDot={{ r: 4 }}
                    name="Absent"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </PanelCard>
      </div>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        <PanelCard
          title="Assignment Breakdown"
          subtitle="Submission statuses"
          actionLabel="Review"
          actionTo="/teacher/assignments"
        >
          {assignmentPieData.length === 0 ? (
            <ChartEmpty text="No assignment submissions yet." />
          ) : (
            <div className="space-y-4">
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie
                    data={assignmentPieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={46}
                    outerRadius={72}
                    paddingAngle={3}
                  >
                    {assignmentPieData.map((_, i) => (
                      <Cell key={i} fill={CHART_SERIES[i % CHART_SERIES.length]} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={CHART_TOOLTIP_STYLE}
                    itemStyle={CHART_TOOLTIP_ITEM_STYLE}
                    labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="grid grid-cols-3 divide-x divide-border border-t border-border pt-3.5 text-center">
                <div className="min-w-0 px-2">
                  <p className="font-mono text-sm font-medium text-primary tabular-nums">
                    {widgets.assignmentStats.submitted}
                  </p>
                  <p className="mt-0.5 truncate font-mono text-[10px] uppercase tracking-[0.08em] text-muted-foreground">Submitted</p>
                </div>
                <div className="min-w-0 px-2">
                  <p className="font-mono text-sm font-medium text-brass-600 dark:text-brass-300 tabular-nums">
                    {widgets.assignmentStats.pending}
                  </p>
                  <p className="mt-0.5 truncate font-mono text-[10px] uppercase tracking-[0.08em] text-muted-foreground">Pending</p>
                </div>
                <div className="min-w-0 px-2">
                  <p className="font-mono text-sm font-medium text-oxblood-600 dark:text-oxblood-300 tabular-nums">
                    {widgets.assignmentStats.late}
                  </p>
                  <p className="mt-0.5 truncate font-mono text-[10px] uppercase tracking-[0.08em] text-muted-foreground">Late</p>
                </div>
              </div>
            </div>
          )}
        </PanelCard>

        <PanelCard title="Exam Summary" subtitle="Pass / fail overview" actionLabel="Exams" actionTo="/teacher/exams">
          <div className="grid grid-cols-3 divide-x divide-border py-5 text-center">
            <div className="min-w-0 px-2">
              <p className="font-display text-3xl font-medium leading-none text-foreground tabular-nums">
                {widgets.examStats.total}
              </p>
              <p className="mt-2 truncate font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">Total</p>
            </div>
            <div className="min-w-0 px-2">
              <p className="font-display text-3xl font-medium leading-none text-pine-600 dark:text-pine-300 tabular-nums">
                {widgets.examStats.passCount}
              </p>
              <p className="mt-2 truncate font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">Pass</p>
            </div>
            <div className="min-w-0 px-2">
              <p className="font-display text-3xl font-medium leading-none text-oxblood-600 dark:text-oxblood-300 tabular-nums">
                {widgets.examStats.failCount}
              </p>
              <p className="mt-2 truncate font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">Fail</p>
            </div>
          </div>
          <div className="mt-2 flex items-center justify-between gap-3 border-t border-border pt-3.5 text-[13px]">
            <span className="min-w-0 truncate text-muted-foreground">Average score</span>
            <span className="shrink-0 font-mono text-[13.5px] font-medium text-foreground tabular-nums">
              {widgets.examStats.averageScore}%
            </span>
          </div>
        </PanelCard>

        <PanelCard
          title="Resource Analytics"
          subtitle="Uploaded materials by type"
          actionLabel="Library"
          actionTo="/teacher/resources"
        >
          {resourcePieData.length === 0 ? (
            <ChartEmpty text="No resources uploaded yet." />
          ) : (
            <div className="space-y-3">
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie
                    data={resourcePieData}
                    dataKey="count"
                    nameKey="type"
                    cx="50%"
                    cy="50%"
                    innerRadius={46}
                    outerRadius={72}
                    paddingAngle={3}
                  >
                    {resourcePieData.map((_, i) => (
                      <Cell key={i} fill={CHART_SERIES[i % CHART_SERIES.length]} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={CHART_TOOLTIP_STYLE}
                    itemStyle={CHART_TOOLTIP_ITEM_STYLE}
                    labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="border-t border-border pt-3 text-center font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
                Total resources:{' '}
                <span className="font-medium text-foreground tabular-nums">
                  {widgets.resourceAnalytics.total}
                </span>
              </div>
            </div>
          )}
        </PanelCard>
      </div>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        <PanelCard
          title="Student Performance"
          subtitle="Average scores by learner"
          actionLabel="Students"
          actionTo="/teacher/students"
        >
          {widgets.studentPerformance.length === 0 ? (
            <ChartEmpty text="No evaluated scores yet." />
          ) : (
            <div className="max-h-[240px] divide-y divide-border/70 overflow-y-auto scrollbar-hide">
              {widgets.studentPerformance.map((s, i) => (
                <div key={`${s.studentName}-${i}`} className="flex items-center justify-between gap-3 py-2.5 text-[13px]">
                  <span className="truncate font-medium text-foreground">{s.studentName}</span>
                  <Badge
                    variant={s.averageScore >= 75 ? 'success' : s.averageScore >= 50 ? 'secondary' : 'destructive'}
                    className="shrink-0 font-mono tabular-nums"
                  >
                    {s.averageScore}%
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </PanelCard>

        <PanelCard title="Recent Notices" subtitle="Campus announcements" actionLabel="View all" actionTo="/teacher/notices">
          {widgets.recentNotices.length === 0 ? (
            <ChartEmpty text="No active notices." />
          ) : (
            <div className="divide-y divide-border/70">
              {widgets.recentNotices.map((n, i) => (
                <div key={`${n.title}-${i}`} className="flex items-center justify-between gap-4 py-3 text-[13px]">
                  <span className="truncate font-medium text-foreground">{n.title}</span>
                  <span className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
                    {formatDate(n.date)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </PanelCard>

        <PanelCard title="Upcoming Deadlines" subtitle="Exams and assignment due dates">
          {widgets.upcomingDeadlines.length === 0 ? (
            <ChartEmpty text="No upcoming deadlines." />
          ) : (
            <div className="divide-y divide-border/70">
              {widgets.upcomingDeadlines.map((d, i) => (
                <div key={`${d.title}-${i}`} className="flex items-center justify-between gap-3 py-3 text-[13px]">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{d.title}</p>
                    <p className="font-mono text-[11px] text-muted-foreground tabular-nums">{formatDate(d.dueDate)}</p>
                  </div>
                  <Badge variant={d.type === 'EXAM' ? 'destructive' : 'secondary'} className="shrink-0">
                    {d.type}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </PanelCard>
      </div>
    </div>
  );
}
