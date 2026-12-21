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
  BookOpen,
  Layers,
  Calendar,
  Clock,
  Users,
  ClipboardCheck,
  FileText,
  TrendingUp,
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
  MetricTile,
  PanelCard,
  QuickActionCard,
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
        eyebrow="Faculty Workspace"
        title="Teaching command center"
        description="Track today's classes, mark batch attendance, review pending submissions, and monitor student outcomes."
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void loadDashboard(true)}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-secondary/60 px-4 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Refresh</span>
            </button>
            <Link
              to="/teacher/attendance"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              <ClipboardCheck className="h-4 w-4" />
              <span>Mark attendance</span>
            </Link>
          </div>
        }
      />

      {/* Quick Actions */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <QuickActionCard
          title="Live classes"
          description="Host or join today's session"
          to="/teacher/live"
          icon={Video}
        />
        <QuickActionCard
          title="Assignments"
          description={`${kpis.pendingAssignmentReviews} pending reviews`}
          to="/teacher/assignments"
          icon={FileText}
        />
        <QuickActionCard
          title="Upload resources"
          description="Share notes & lab manuals"
          to="/teacher/resources"
          icon={Upload}
        />
        <QuickActionCard
          title="Student chat"
          description="Reply to batch threads"
          to="/teacher/chat"
          icon={MessageSquare}
        />
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
        <MetricTile label="Assigned Subjects" value={kpis.assignedSubjects} icon={BookOpen} tone="brass" />
        <MetricTile label="Assigned Batches" value={kpis.assignedBatches} icon={Layers} />
        <MetricTile label="Today's Classes" value={kpis.todayClasses} icon={Calendar} tone={kpis.todayClasses > 0 ? 'emerald' : 'default'} />
        <MetricTile label="Avg Attendance" value={`${kpis.averageAttendance}%`} icon={Users} tone={kpis.averageAttendance >= 75 ? 'emerald' : 'warning'} />
        <MetricTile label="Pending Reviews" value={kpis.pendingAssignmentReviews} icon={ClipboardCheck} tone={kpis.pendingAssignmentReviews > 0 ? 'terracotta' : 'emerald'} />
        <MetricTile label="Upcoming Classes" value={kpis.upcomingClasses} icon={Clock} />
        <MetricTile label="Upcoming Exams" value={kpis.upcomingExams} icon={FileText} />
        <MetricTile label="Avg Student Score" value={`${kpis.averageStudentScore}%`} icon={TrendingUp} tone={kpis.averageStudentScore >= 60 ? 'sapphire' : 'warning'} />
        <MetricTile label="Resources Shared" value={kpis.totalResourcesUploaded} icon={Upload} />
        <MetricTile label="Evaluated Exams" value={widgets.examStats.total} icon={BookOpen} />
      </div>

      {/* Schedule & Charts */}
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        <PanelCard title="Today's Schedule" subtitle="Assigned sessions" actionLabel="Timetable" actionTo="/teacher/timetable">
          {widgets.todaySchedule.length === 0 ? (
            <ChartEmpty text="No classes scheduled for today." />
          ) : (
            <div className="space-y-3">
              {widgets.todaySchedule.map((s, i) => (
                <div
                  key={`${s.title}-${i}`}
                  className="flex items-start justify-between gap-3 rounded-xl border border-border bg-secondary/40 p-3.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{s.title}</p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">{s.batch}</p>
                  </div>
                  <Badge variant="default" className="font-mono shrink-0">
                    {s.time}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </PanelCard>

        <PanelCard title="Attendance Trends" subtitle="Recent sessions" actionLabel="Open" actionTo="/teacher/attendance">
          {widgets.attendanceTrends.length === 0 ? (
            <ChartEmpty text="No attendance history yet." />
          ) : (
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
                <Line type="monotone" dataKey="present" stroke={CHART_PALETTE.emerald} strokeWidth={2.5} dot={{ r: 3 }} name="Present" />
                <Line type="monotone" dataKey="absent" stroke={CHART_PALETTE.burgundy} strokeWidth={2.5} dot={{ r: 3 }} name="Absent" />
              </LineChart>
            </ResponsiveContainer>
          )}
        </PanelCard>

        <PanelCard title="Assignment Breakdown" subtitle="Submission statuses" actionLabel="Review" actionTo="/teacher/assignments">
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
                    innerRadius={45}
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
              <div className="grid grid-cols-3 gap-1.5 text-center sm:gap-2">
                <div className="min-w-0 rounded-lg border border-border bg-secondary/40 px-1.5 py-2">
                  <p className="font-mono text-sm font-medium text-[#b45309] dark:text-[#fbbf24] tabular-nums">{widgets.assignmentStats.submitted}</p>
                  <p className="truncate text-[10px] text-muted-foreground sm:text-[11px]">Submitted</p>
                </div>
                <div className="min-w-0 rounded-lg border border-border bg-secondary/40 px-1.5 py-2">
                  <p className="font-mono text-sm font-medium text-[#1d4ed8] dark:text-[#93c5fd] tabular-nums">{widgets.assignmentStats.pending}</p>
                  <p className="truncate text-[10px] text-muted-foreground sm:text-[11px]">Pending</p>
                </div>
                <div className="min-w-0 rounded-lg border border-border bg-secondary/40 px-1.5 py-2">
                  <p className="font-mono text-sm font-medium text-[#9f1239] dark:text-[#fda4af] tabular-nums">{widgets.assignmentStats.late}</p>
                  <p className="truncate text-[10px] text-muted-foreground sm:text-[11px]">Late</p>
                </div>
              </div>
            </div>
          )}
        </PanelCard>
      </div>

      {/* Performance & Resources */}
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        <PanelCard title="Exam Summary" subtitle="Pass / fail overview" actionLabel="Exams" actionTo="/teacher/exams">
          <div className="grid grid-cols-3 gap-2 text-center sm:gap-3">
            <div className="min-w-0 rounded-xl border border-border bg-secondary/40 p-2.5 sm:p-4">
              <p className="font-display text-lg font-medium text-foreground tabular-nums sm:text-2xl">{widgets.examStats.total}</p>
              <p className="mt-1 truncate text-[11px] text-muted-foreground sm:text-xs">Total</p>
            </div>
            <div className="min-w-0 rounded-xl border border-[#15803d]/25 bg-[#15803d]/10 p-2.5 sm:p-4">
              <p className="font-display text-lg font-medium text-[#15803d] dark:text-[#4ade80] tabular-nums sm:text-2xl">{widgets.examStats.passCount}</p>
              <p className="mt-1 truncate text-[11px] text-[#15803d]/80 dark:text-[#4ade80]/80 sm:text-xs">Pass</p>
            </div>
            <div className="min-w-0 rounded-xl border border-[#b0183a]/25 bg-[#b0183a]/10 p-2.5 sm:p-4">
              <p className="font-display text-lg font-medium text-[#9f1239] dark:text-[#fda4af] tabular-nums sm:text-2xl">{widgets.examStats.failCount}</p>
              <p className="mt-1 truncate text-[11px] text-[#9f1239]/80 dark:text-[#fda4af]/80 sm:text-xs">Fail</p>
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-border bg-background/60 px-3 py-3 text-sm sm:px-4">
            <span className="min-w-0 truncate text-muted-foreground">Average Score</span>
            <span className="shrink-0 font-mono font-medium text-[#1d4ed8] dark:text-[#93c5fd] tabular-nums">{widgets.examStats.averageScore}%</span>
          </div>
        </PanelCard>

        <PanelCard title="Student Performance" subtitle="Average scores by learner" actionLabel="Students" actionTo="/teacher/students">
          {widgets.studentPerformance.length === 0 ? (
            <ChartEmpty text="No evaluated scores yet." />
          ) : (
            <div className="max-h-[240px] space-y-2.5 overflow-y-auto scrollbar-hide">
              {widgets.studentPerformance.map((s, i) => (
                <div
                  key={`${s.studentName}-${i}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-secondary/40 px-3.5 py-2.5 text-sm"
                >
                  <span className="truncate font-medium text-foreground">{s.studentName}</span>
                  <Badge
                    variant={s.averageScore >= 75 ? 'success' : s.averageScore >= 50 ? 'default' : 'destructive'}
                    className="shrink-0 font-mono tabular-nums"
                  >
                    {s.averageScore}%
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </PanelCard>

        <PanelCard title="Resource Analytics" subtitle="Uploaded materials by type" actionLabel="Library" actionTo="/teacher/resources">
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
                    innerRadius={45}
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
              <p className="text-center text-xs text-muted-foreground">
                Total resources: <span className="font-mono font-medium text-foreground">{widgets.resourceAnalytics.total}</span>
              </p>
            </div>
          )}
        </PanelCard>
      </div>

      {/* Notices & Deadlines */}
      <div className="grid gap-5 lg:grid-cols-2">
        <PanelCard title="Recent Notices" subtitle="Campus announcements" actionLabel="View all" actionTo="/teacher/notices">
          {widgets.recentNotices.length === 0 ? (
            <ChartEmpty text="No active notices." />
          ) : (
            <div className="space-y-2.5">
              {widgets.recentNotices.map((n, i) => (
                <div
                  key={`${n.title}-${i}`}
                  className="flex items-center justify-between gap-4 rounded-xl border border-border bg-secondary/40 px-4 py-3 text-sm"
                >
                  <span className="truncate font-medium text-foreground">{n.title}</span>
                  <span className="shrink-0 font-mono text-xs text-muted-foreground">{formatDate(n.date)}</span>
                </div>
              ))}
            </div>
          )}
        </PanelCard>

        <PanelCard title="Upcoming Deadlines" subtitle="Exams and assignment due dates">
          {widgets.upcomingDeadlines.length === 0 ? (
            <ChartEmpty text="No upcoming deadlines." />
          ) : (
            <div className="space-y-2.5">
              {widgets.upcomingDeadlines.map((d, i) => (
                <div
                  key={`${d.title}-${i}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-secondary/40 px-4 py-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{d.title}</p>
                    <p className="font-mono text-xs text-muted-foreground">{formatDate(d.dueDate)}</p>
                  </div>
                  <Badge variant={d.type === 'EXAM' ? 'destructive' : 'default'} className="shrink-0">{d.type}</Badge>
                </div>
              ))}
            </div>
          )}
        </PanelCard>
      </div>
    </div>
  );
}
