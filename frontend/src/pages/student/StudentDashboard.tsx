import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from 'recharts';
import {
  Clock,
  ClipboardList,
  CheckCircle,
  FileText,
  TrendingUp,
  Video,
  Download,
  Bell,
  Calendar,
  Award,
  RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Badge } from '@/components/ui/badge';
import PageLoader from '@/components/common/PageLoader';
import {
  CHART_AXIS_TICK,
  CHART_CURSOR_FILL,
  CHART_GRID_STROKE,
  CHART_PALETTE,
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
            ? 'Unable to load your learning space right now. Please try again.'
            : json?.message || 'Unable to load your dashboard metrics.';
        throw new Error(safeMessage);
      }
      if (!json) {
        throw new Error('Unable to load your learning space right now. Please try again.');
      }
      return json;
    } catch (err) {
      lastError =
        err instanceof Error
          ? err
          : new Error('Unable to load your learning space right now. Please try again.');
      if (attempt === 1 && err instanceof TypeError) {
        await new Promise((r) => setTimeout(r, 800));
        continue;
      }
      throw lastError;
    }
  }
  throw lastError || new Error('Unable to load your learning space right now. Please try again.');
}

interface StudentKPIs {
  attendancePercentage: number;
  assignmentsPending: number;
  assignmentsCompleted: number;
  upcomingExams: number;
  averageScore: number;
  recordedLecturesAvailable: number;
  downloadedResources: number;
  recentNotifications: number;
  aiQuestionsAsked: number;
}

interface StudentWidgets {
  todayClasses: { title: string; time: string; subject: string }[];
  upcomingClasses: { title: string; time: string; subject: string }[];
  attendanceTrends: { date: string; status: string }[];
  assignmentDeadlines: { title: string; dueDate: string; status: string }[];
  examCalendar: { title: string; date: string; subject: string }[];
  recentNotices: { title: string; date: string }[];
  learningProgress: { subject: string; completed: number; total: number }[];
  studyAnalytics: { totalStudyHours: number; completedResources: number; quizScores: number[] };
}

interface DashboardData {
  kpis: StudentKPIs;
  widgets: StudentWidgets;
}

export default function StudentDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async (forceRefresh = false) => {
    setLoading(true);
    setError(null);
    try {
      const json = await fetchApi(forceRefresh ? '/student?refresh=true' : '/student');
      if (json.success && json.data) {
        setData(json.data);
      } else {
        setError('Unable to load your dashboard metrics.');
      }
    } catch (e: unknown) {
      const message =
        e instanceof Error
          ? e.message
          : 'Unable to load your learning space right now. Please try again.';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  if (loading) return <PageLoader message="Loading your learning space..." />;
  if (error || !data) {
    return (
      <DashboardErrorState
        message={error || 'Unable to load your learning space right now. Please try again.'}
        onRetry={() => void loadDashboard(true)}
      />
    );
  }

  const { kpis, widgets } = data;
  const nowIso = new Date().toISOString();

  const attendanceTrendData = widgets.attendanceTrends
    .filter((a) => a.status)
    .reduce<{ date: string; present: number; absent: number }[]>((acc, a) => {
      const existing = acc.find((x) => x.date === a.date);
      if (existing) {
        if (a.status === 'PRESENT') existing.present += 1;
        else existing.absent += 1;
      } else {
        acc.push({
          date: a.date,
          present: a.status === 'PRESENT' ? 1 : 0,
          absent: a.status === 'ABSENT' ? 1 : 0,
        });
      }
      return acc;
    }, []);

  return (
    <div className="space-y-6">
      <DashboardHero
        eyebrow="Student Portal"
        title="Your semester at a glance"
        description="Stay on top of live lectures, attendance percentages, assignment due dates, and upcoming exams."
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
              to="/student/live"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              <Video className="h-4 w-4" />
              <span>Join live class</span>
            </Link>
          </div>
        }
      />

      {/* Quick Actions */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <QuickActionCard
          title="Assignments"
          description={`${kpis.assignmentsPending} pending tasks`}
          to="/student/assignments"
          icon={ClipboardList}
        />
        <QuickActionCard
          title="Recordings"
          description={`${kpis.recordedLecturesAvailable} lectures available`}
          to="/student/recordings"
          icon={Video}
        />
        <QuickActionCard
          title="Exam results"
          description={`Avg score ${kpis.averageScore}%`}
          to="/student/results"
          icon={Award}
        />
        <QuickActionCard
          title="Downloads"
          description="Notes & offline resources"
          to="/student/downloads"
          icon={Download}
        />
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
        <MetricTile
          label="Attendance"
          value={`${kpis.attendancePercentage}%`}
          icon={Clock}
          tone={kpis.attendancePercentage >= 75 ? 'emerald' : 'danger'}
          hint={kpis.attendancePercentage >= 75 ? 'On track' : 'Below 75% threshold'}
        />
        <MetricTile
          label="Pending Assignments"
          value={kpis.assignmentsPending}
          icon={ClipboardList}
          tone={kpis.assignmentsPending > 0 ? 'warning' : 'emerald'}
        />
        <MetricTile
          label="Completed Work"
          value={kpis.assignmentsCompleted}
          icon={CheckCircle}
          tone="brass"
        />
        <MetricTile
          label="Average Score"
          value={`${kpis.averageScore}%`}
          icon={TrendingUp}
          tone={kpis.averageScore >= 60 ? 'sapphire' : 'warning'}
        />
        <MetricTile label="Upcoming Exams" value={kpis.upcomingExams} icon={FileText} />
        <MetricTile label="Recorded Lectures" value={kpis.recordedLecturesAvailable} icon={Video} />
        <MetricTile label="Downloads" value={kpis.downloadedResources} icon={Download} />
        <MetricTile label="Notifications" value={kpis.recentNotifications} icon={Bell} />
      </div>

      {/* Classes & Attendance */}
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        <PanelCard title="Today's Classes" subtitle="Live and scheduled" actionLabel="Timetable" actionTo="/student/timetable">
          {widgets.todayClasses.length === 0 ? (
            <ChartEmpty text="No classes scheduled today." />
          ) : (
            <div className="space-y-3">
              {widgets.todayClasses.map((c, i) => (
                <div
                  key={`${c.title}-${i}`}
                  className="flex items-start justify-between gap-3 rounded-xl border border-border bg-secondary/40 p-3.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{c.title}</p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">{c.subject}</p>
                  </div>
                  <Badge variant="default" className="font-mono shrink-0">
                    {c.time}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </PanelCard>

        <PanelCard title="Upcoming Classes" subtitle="Next sessions">
          {widgets.upcomingClasses.length === 0 ? (
            <ChartEmpty text="No upcoming classes yet." />
          ) : (
            <div className="max-h-[250px] space-y-3 overflow-y-auto scrollbar-hide">
              {widgets.upcomingClasses.map((c, i) => (
                <div
                  key={`${c.title}-${i}`}
                  className="flex items-start justify-between gap-3 rounded-xl border border-border bg-secondary/40 p-3.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{c.title}</p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">{c.subject}</p>
                  </div>
                  <Badge variant="secondary" className="font-mono shrink-0">
                    {c.time}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </PanelCard>

        <PanelCard title="Attendance Trends" subtitle="Present vs absent" actionLabel="Details" actionTo="/student/attendance">
          {attendanceTrendData.length === 0 ? (
            <ChartEmpty text="No attendance entries yet." />
          ) : (
            <ResponsiveContainer width="100%" height={230}>
              <BarChart data={attendanceTrendData}>
                <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_STROKE} vertical={false} />
                <XAxis dataKey="date" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} minTickGap={18} />
                <YAxis tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} width={28} />
                <Tooltip
                  contentStyle={CHART_TOOLTIP_STYLE}
                  itemStyle={CHART_TOOLTIP_ITEM_STYLE}
                  labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                  cursor={CHART_CURSOR_FILL}
                />
                <Bar dataKey="present" fill={CHART_PALETTE.emerald} name="Present" radius={[5, 5, 0, 0]} />
                <Bar dataKey="absent" fill={CHART_PALETTE.burgundy} name="Absent" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </PanelCard>
      </div>

      {/* Deadlines, Exams, Progress */}
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        <PanelCard title="Assignment Deadlines" subtitle="Track submissions" actionLabel="Open" actionTo="/student/assignments">
          {widgets.assignmentDeadlines.length === 0 ? (
            <ChartEmpty text="No assignment deadlines." />
          ) : (
            <div className="max-h-[240px] space-y-2.5 overflow-y-auto scrollbar-hide">
              {widgets.assignmentDeadlines.map((a, i) => {
                const isOverdue = a.dueDate < nowIso && a.status === 'PENDING';
                const variant =
                  a.status === 'COMPLETED' ? 'success' : isOverdue ? 'destructive' : 'warning';
                const label = a.status === 'COMPLETED' ? 'Done' : isOverdue ? 'Overdue' : 'Pending';
                return (
                  <div
                    key={`${a.title}-${i}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border bg-secondary/40 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">{a.title}</p>
                      <p className="font-mono text-xs text-muted-foreground">{formatDate(a.dueDate)}</p>
                    </div>
                    <Badge variant={variant} className="shrink-0">{label}</Badge>
                  </div>
                );
              })}
            </div>
          )}
        </PanelCard>

        <PanelCard title="Exam Calendar" subtitle="Upcoming assessments" actionLabel="Exams" actionTo="/student/exams">
          {widgets.examCalendar.length === 0 ? (
            <ChartEmpty text="No exams scheduled." />
          ) : (
            <div className="max-h-[240px] space-y-2.5 overflow-y-auto scrollbar-hide">
              {widgets.examCalendar.map((e, i) => (
                <div
                  key={`${e.title}-${i}`}
                  className="flex items-start gap-3 rounded-xl border border-border bg-secondary/40 px-3.5 py-3"
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary-soft-foreground">
                    <Calendar className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{e.title}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {e.subject} · <span className="font-mono">{formatDate(e.date)}</span>
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </PanelCard>

        <PanelCard title="Course Progress" subtitle="Completion by subject">
          {widgets.learningProgress.length === 0 ? (
            <ChartEmpty text="No subject progress data yet." />
          ) : (
            <div className="space-y-4">
              {widgets.learningProgress.map((p, i) => {
                const pct = p.total > 0 ? Math.round((p.completed / p.total) * 100) : 0;
                return (
                  <div key={`${p.subject}-${i}`} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-medium text-foreground">{p.subject}</span>
                      <span className="shrink-0 font-mono text-muted-foreground tabular-nums">
                        {p.completed}/{p.total} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </PanelCard>
      </div>

      {/* Notices & Study Analytics */}
      <div className="grid gap-5 lg:grid-cols-2">
        <PanelCard title="Recent Notices" subtitle="College announcements" actionLabel="View all" actionTo="/student/notices">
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

        <PanelCard title="Study Analytics" subtitle="Progress metrics" actionLabel="Results" actionTo="/student/results">
          <div className="grid grid-cols-3 gap-1.5 text-center sm:gap-3">
            <div className="min-w-0 rounded-xl border border-border bg-secondary/40 p-2 sm:p-4">
              <p className="font-display text-lg font-medium text-foreground tabular-nums sm:text-2xl">
                {widgets.studyAnalytics.totalStudyHours}
              </p>
              <p className="mt-1 text-[10px] leading-tight text-muted-foreground sm:text-xs">Study Hours</p>
            </div>
            <div className="min-w-0 rounded-xl border border-border bg-secondary/40 p-2 sm:p-4">
              <p className="font-display text-lg font-medium text-[#1d4ed8] dark:text-[#93c5fd] tabular-nums sm:text-2xl">
                {widgets.studyAnalytics.completedResources}
              </p>
              <p className="mt-1 text-[10px] leading-tight text-muted-foreground sm:text-xs">Resources Done</p>
            </div>
            <div className="min-w-0 rounded-xl border border-border bg-secondary/40 p-2 sm:p-4">
              <p className="font-display text-lg font-medium text-[#15803d] dark:text-[#4ade80] tabular-nums sm:text-2xl">
                {widgets.studyAnalytics.quizScores.length}
              </p>
              <p className="mt-1 text-[10px] leading-tight text-muted-foreground sm:text-xs">Quizzes Taken</p>
            </div>
          </div>
          {widgets.studyAnalytics.quizScores.length > 0 && (
            <div className="mt-4">
              <ResponsiveContainer width="100%" height={150}>
                <LineChart
                  data={widgets.studyAnalytics.quizScores.map((s, i) => ({
                    quiz: `Q${i + 1}`,
                    score: s,
                  }))}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_STROKE} vertical={false} />
                  <XAxis dataKey="quiz" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} minTickGap={12} />
                  <YAxis domain={[0, 100]} tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} width={30} />
                  <Tooltip
                    contentStyle={CHART_TOOLTIP_STYLE}
                    itemStyle={CHART_TOOLTIP_ITEM_STYLE}
                    labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                  />
                  <Line type="monotone" dataKey="score" stroke={CHART_PALETTE.sapphire} strokeWidth={2.5} dot={{ r: 3 }} name="Score %" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </PanelCard>
      </div>
    </div>
  );
}
