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
  FileText,
  TrendingUp,
  Video,
  Download,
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
    <div className="space-y-8 animate-fade-up">
      <DashboardHero
        eyebrow="Student study desk"
        title="Semester overview"
        description="Your daily lecture schedule, attendance standing, coursework ledger, and upcoming examinations."
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void loadDashboard(true)}
              className="inline-flex h-9 items-center gap-2 rounded-sm border border-foreground/20 bg-transparent px-3.5 text-[13px] font-medium text-foreground transition-colors hover:border-foreground/40 hover:bg-secondary/70"
            >
              <RefreshCw className="h-3.5 w-3.5 text-brass" />
              <span>Refresh</span>
            </button>
            <Link
              to="/student/live"
              className="inline-flex h-9 items-center gap-2 rounded-sm border border-primary bg-primary px-4 text-[13px] font-medium text-primary-foreground transition-opacity hover:opacity-92"
            >
              <Video className="h-3.5 w-3.5" />
              <span>Join live class</span>
            </Link>
          </div>
        }
      />

      <MetricLedgerStrip
        items={[
          {
            label: 'Attendance',
            value: `${kpis.attendancePercentage}%`,
            icon: Clock,
            tone: kpis.attendancePercentage >= 75 ? 'emerald' : 'danger',
            hint: kpis.attendancePercentage >= 75 ? 'Above 75% requirement' : 'Below 75% threshold',
          },
          {
            label: 'Pending work',
            value: kpis.assignmentsPending,
            icon: ClipboardList,
            tone: kpis.assignmentsPending > 0 ? 'brass' : 'emerald',
            hint: `${kpis.assignmentsCompleted} completed`,
          },
          {
            label: 'Average score',
            value: `${kpis.averageScore}%`,
            icon: TrendingUp,
            tone: kpis.averageScore >= 60 ? 'sapphire' : 'brass',
            hint: 'Across evaluated exams',
          },
          {
            label: 'Upcoming exams',
            value: kpis.upcomingExams,
            icon: FileText,
            hint: 'Scheduled this term',
          },
        ]}
      />

      <SecondaryStatStrip
        items={[
          { label: 'Completed work', value: kpis.assignmentsCompleted },
          { label: 'Recordings', value: kpis.recordedLecturesAvailable },
          { label: 'Downloads', value: kpis.downloadedResources },
          { label: 'Notifications', value: kpis.recentNotifications },
        ]}
      />

      <QuickActionStrip
        items={[
          {
            title: 'Assignments',
            description: `${kpis.assignmentsPending} pending tasks`,
            to: '/student/assignments',
            icon: ClipboardList,
          },
          {
            title: 'Recordings',
            description: `${kpis.recordedLecturesAvailable} lectures available`,
            to: '/student/recordings',
            icon: Video,
          },
          {
            title: 'Exam results',
            description: `Avg score ${kpis.averageScore}%`,
            to: '/student/results',
            icon: Award,
          },
          {
            title: 'Downloads',
            description: 'Notes & offline resources',
            to: '/student/downloads',
            icon: Download,
          },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <PanelCard
          title="Today's Classes"
          subtitle="Live and scheduled sessions"
          actionLabel="Timetable"
          actionTo="/student/timetable"
          className="lg:col-span-5"
        >
          {widgets.todayClasses.length === 0 ? (
            <ChartEmpty text="No classes scheduled today." />
          ) : (
            <div className="divide-y divide-border">
              {widgets.todayClasses.map((c, i) => (
                <div key={`${c.title}-${i}`} className="flex items-start justify-between gap-4 py-3 first:pt-0">
                  <div className="min-w-0">
                    <p className="truncate font-display text-[15.5px] font-medium text-foreground">{c.title}</p>
                    <p className="mt-0.5 truncate text-[12px] text-muted-foreground">{c.subject}</p>
                  </div>
                  <span className="shrink-0 rounded-sm border border-border bg-secondary/70 px-2 py-0.5 font-mono text-[11px] font-medium text-foreground tabular-nums">
                    {c.time}
                  </span>
                </div>
              ))}
            </div>
          )}
          {widgets.upcomingClasses.length > 0 && (
            <div className="mt-5 border-t border-foreground/15 pt-4">
              <p className="editorial-kicker mb-2.5 text-brass">Up next</p>
              <div className="divide-y divide-border/70">
                {widgets.upcomingClasses.slice(0, 3).map((c, i) => (
                  <div key={`${c.title}-next-${i}`} className="flex items-center justify-between gap-3 py-2.5 last:pb-0">
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-foreground">{c.title}</p>
                      <p className="truncate text-[11.5px] text-muted-foreground">{c.subject}</p>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">{c.time}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </PanelCard>

        <PanelCard
          title="Attendance Trends"
          subtitle="Present vs absent by date"
          actionLabel="Register"
          actionTo="/student/attendance"
          className="lg:col-span-7"
        >
          {attendanceTrendData.length === 0 ? (
            <ChartEmpty text="No attendance entries yet." />
          ) : (
            <>
              <div className="mb-3 flex items-center gap-4 font-mono text-[10.5px] uppercase tracking-[0.08em] text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2 w-2 rounded-sm bg-pine-900 dark:bg-pine-400" aria-hidden="true" />
                  Present
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2 w-2 rounded-sm bg-oxblood-500" aria-hidden="true" />
                  Absent
                </span>
              </div>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={attendanceTrendData} barGap={3}>
                  <CartesianGrid strokeDasharray="2 4" stroke={CHART_GRID_STROKE} vertical={false} />
                  <XAxis dataKey="date" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} minTickGap={18} />
                  <YAxis tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} width={28} />
                  <Tooltip
                    contentStyle={CHART_TOOLTIP_STYLE}
                    itemStyle={CHART_TOOLTIP_ITEM_STYLE}
                    labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                    cursor={CHART_CURSOR_FILL}
                  />
                  <Bar dataKey="present" fill={CHART_PALETTE.cobalt} name="Present" radius={[1, 1, 0, 0]} />
                  <Bar dataKey="absent" fill={CHART_PALETTE.vermilion} name="Absent" radius={[1, 1, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </>
          )}
        </PanelCard>
      </div>

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        <PanelCard
          title="Assignment Deadlines"
          subtitle="Track coursework submissions"
          actionLabel="Open"
          actionTo="/student/assignments"
        >
          {widgets.assignmentDeadlines.length === 0 ? (
            <ChartEmpty text="No assignment deadlines." />
          ) : (
            <div className="max-h-[250px] divide-y divide-border overflow-y-auto scrollbar-hide">
              {widgets.assignmentDeadlines.map((a, i) => {
                const isOverdue = a.dueDate < nowIso && a.status === 'PENDING';
                const variant =
                  a.status === 'COMPLETED' ? 'success' : isOverdue ? 'destructive' : 'warning';
                const label = a.status === 'COMPLETED' ? 'Done' : isOverdue ? 'Overdue' : 'Pending';
                return (
                  <div key={`${a.title}-${i}`} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-foreground">{a.title}</p>
                      <p className="mt-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">{formatDate(a.dueDate)}</p>
                    </div>
                    <Badge variant={variant} className="shrink-0">
                      {label}
                    </Badge>
                  </div>
                );
              })}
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
                    <div className="flex items-center justify-between gap-2 text-[12.5px]">
                      <span className="truncate font-medium text-foreground">{p.subject}</span>
                      <span className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
                        {p.completed}/{p.total} · {pct}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-sm bg-secondary">
                      <div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} />
                    </div>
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
            <div className="max-h-[250px] divide-y divide-border overflow-y-auto scrollbar-hide">
              {widgets.examCalendar.map((e, i) => (
                <div key={`${e.title}-${i}`} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                  <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brass" />
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-foreground">{e.title}</p>
                    <p className="mt-0.5 truncate text-[12px] text-muted-foreground">
                      {e.subject} · <span className="font-mono text-[11px] tabular-nums">{formatDate(e.date)}</span>
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </PanelCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <PanelCard title="Recent Notices" subtitle="College announcements" actionLabel="View all" actionTo="/student/notices">
          {widgets.recentNotices.length === 0 ? (
            <ChartEmpty text="No active notices." />
          ) : (
            <div className="divide-y divide-border">
              {widgets.recentNotices.map((n, i) => (
                <div key={`${n.title}-${i}`} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0 text-[13px]">
                  <span className="truncate font-medium text-foreground">{n.title}</span>
                  <span className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
                    {formatDate(n.date)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </PanelCard>

        <PanelCard title="Study Analytics" subtitle="Progress metrics" actionLabel="Results" actionTo="/student/results">
          <div className="grid grid-cols-3 divide-x divide-border border-b border-border pb-4 text-center">
            <div className="min-w-0 px-2">
              <p className="font-display text-[28px] font-medium leading-none text-foreground tabular-nums">
                {widgets.studyAnalytics.totalStudyHours}
              </p>
              <p className="editorial-kicker mt-2 text-muted-foreground">Study hrs</p>
            </div>
            <div className="min-w-0 px-2">
              <p className="font-display text-[28px] font-medium leading-none text-primary tabular-nums">
                {widgets.studyAnalytics.completedResources}
              </p>
              <p className="editorial-kicker mt-2 text-muted-foreground">Resources</p>
            </div>
            <div className="min-w-0 px-2">
              <p className="font-display text-[28px] font-medium leading-none text-pine-600 dark:text-pine-300 tabular-nums">
                {widgets.studyAnalytics.quizScores.length}
              </p>
              <p className="editorial-kicker mt-2 text-muted-foreground">Quizzes</p>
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
                  <CartesianGrid strokeDasharray="2 4" stroke={CHART_GRID_STROKE} vertical={false} />
                  <XAxis dataKey="quiz" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} minTickGap={12} />
                  <YAxis domain={[0, 100]} tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} width={30} />
                  <Tooltip
                    contentStyle={CHART_TOOLTIP_STYLE}
                    itemStyle={CHART_TOOLTIP_ITEM_STYLE}
                    labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                  />
                  <Line
                    type="monotone"
                    dataKey="score"
                    stroke={CHART_PALETTE.brass}
                    strokeWidth={2}
                    dot={{ r: 3, fill: CHART_PALETTE.cobalt, stroke: CHART_PALETTE.brass, strokeWidth: 1.5 }}
                    activeDot={{ r: 4, fill: CHART_PALETTE.brass }}
                    name="Score %"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </PanelCard>
      </div>
    </div>
  );
}
