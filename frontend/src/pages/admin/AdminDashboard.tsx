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
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  Users,
  Video,
  Clock,
  CheckCircle,
  Percent,
  UserPlus,
  Calendar,
  Megaphone,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Badge } from '@/components/ui/badge';
import PageLoader from '@/components/common/PageLoader';
import LiveKitDiagnosticsWidget from '@/components/dashboard/LiveKitDiagnosticsWidget';
import {
  CHART_AXIS_TICK,
  CHART_CURSOR_FILL,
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
import { formatDate, formatTime } from '@/lib/utils';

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
            ? 'Unable to load the campus portal right now. Please try again.'
            : json?.message || 'Unable to load administrator metrics.';
        throw new Error(safeMessage);
      }
      if (!json) {
        throw new Error('Unable to load the campus portal right now. Please try again.');
      }
      return json;
    } catch (err) {
      lastError =
        err instanceof Error
          ? err
          : new Error('Unable to load the campus portal right now. Please try again.');
      if (attempt === 1 && err instanceof TypeError) {
        await new Promise((r) => setTimeout(r, 800));
        continue;
      }
      throw lastError;
    }
  }
  throw lastError || new Error('Unable to load the campus portal right now. Please try again.');
}

interface AdminKPIs {
  totalStudents: number;
  totalTeachers: number;
  totalCourses: number;
  totalSubjects: number;
  totalBatches: number;
  activeLiveClasses: number;
  totalAssignments: number;
  totalExams: number;
  averageAttendance: number;
  assignmentSubmissionRate: number;
  passPercentage: number;
  aiUsageCount: number;
}

interface AdminWidgets {
  instituteStats: { name: string; value: number }[];
  attendanceTrends: { date: string; present: number; absent: number }[];
  examTrends: { date: string; pass: number; fail: number }[];
  assignmentTrends: { date: string; submitted: number; pending: number }[];
  recentActivities: { action: string; entity: string; user: string; date: string }[];
  upcomingEvents: { type: string; title: string; date: string }[];
  lowAttendanceAlerts: { studentName: string; percentage: number }[];
  systemStatus: { service: string; status: string }[];
  communicationTrends: { date: string; notices: number; notifications: number }[];
  aiUsageTrends: { date: string; count: number }[];
}

interface DashboardData {
  kpis: AdminKPIs;
  widgets: AdminWidgets;
}

export default function AdminDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async (forceRefresh = false) => {
    setLoading(true);
    setError(null);
    try {
      const json = await fetchApi(forceRefresh ? '/admin?refresh=true' : '/admin');
      if (json.success && json.data) {
        setData(json.data);
      } else {
        setError('Unable to load administrator metrics.');
      }
    } catch (e: unknown) {
      const message =
        e instanceof Error
          ? e.message
          : 'Unable to load the campus portal right now. Please try again.';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  if (loading) return <PageLoader message="Loading campus overview..." />;
  if (error || !data) {
    return (
      <DashboardErrorState
        message={error || 'Unable to load the campus portal right now. Please try again.'}
        onRetry={() => void loadDashboard(true)}
      />
    );
  }

  const { kpis, widgets } = data;
  const allServicesHealthy = widgets.systemStatus.every((s) => s.status === 'healthy');

  return (
    <div className="space-y-6">
      <DashboardHero
        eyebrow="Administrator workspace"
        title="Campus overview"
        description="Enrollment, attendance compliance, exam results, and live service health across K.E.S. Shroff College."
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void loadDashboard(true)}
              className="inline-flex h-9 items-center gap-2 rounded-sm border border-foreground/20 bg-card px-3.5 text-[13px] font-medium text-foreground transition-colors hover:border-foreground/40 hover:bg-secondary/70"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Refresh</span>
            </button>
            <Link
              to="/admin/notices"
              className="inline-flex h-9 items-center gap-2 rounded-sm border border-primary bg-primary px-4 text-[13px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              <Megaphone className="h-3.5 w-3.5" />
              <span>Post notice</span>
            </Link>
          </div>
        }
      />

      <MetricLedgerStrip
        items={[
          {
            label: 'Total students',
            value: kpis.totalStudents,
            icon: Users,
            hint: `${kpis.totalBatches} active batches`,
          },
          {
            label: 'Average attendance',
            value: `${kpis.averageAttendance}%`,
            icon: Clock,
            tone: kpis.averageAttendance >= 75 ? 'emerald' : 'warning',
            hint: kpis.averageAttendance >= 75 ? 'Above 75% requirement' : 'Below 75% threshold',
          },
          {
            label: 'Submission rate',
            value: `${kpis.assignmentSubmissionRate}%`,
            icon: CheckCircle,
            tone: 'sapphire',
            hint: `${kpis.totalAssignments} assignments published`,
          },
          {
            label: 'Pass rate',
            value: `${kpis.passPercentage}%`,
            icon: Percent,
            tone: kpis.passPercentage >= 60 ? 'emerald' : 'warning',
            hint: `${kpis.totalExams} exams recorded`,
          },
        ]}
      />

      <SecondaryStatStrip
        items={[
          { label: 'Faculty', value: kpis.totalTeachers },
          { label: 'Courses', value: kpis.totalCourses },
          { label: 'Subjects', value: kpis.totalSubjects },
          {
            label: 'Live classes',
            value: kpis.activeLiveClasses,
            tone: kpis.activeLiveClasses > 0 ? 'emerald' : 'default',
          },
          {
            label: 'Services',
            value: allServicesHealthy ? 'Healthy' : 'Attention',
            tone: allServicesHealthy ? 'emerald' : 'danger',
          },
        ]}
      />

      <QuickActionStrip
        items={[
          {
            title: 'Manage students',
            description: 'Profiles, batches & imports',
            to: '/admin/students',
            icon: UserPlus,
          },
          {
            title: 'Schedule lectures',
            description: 'Live classes & sessions',
            to: '/admin/lectures',
            icon: Video,
          },
          {
            title: 'Timetable',
            description: 'Weekly slots & rooms',
            to: '/admin/timetable',
            icon: Calendar,
          },
          {
            title: 'Security & audit',
            description: 'Sessions & access logs',
            to: '/admin/security',
            icon: ShieldCheck,
          },
        ]}
      />

      <div className="grid gap-5 lg:grid-cols-12">
        <PanelCard
          title="Attendance Trends"
          subtitle="Daily present vs absent counts over the last 30 days"
          actionLabel="View all"
          actionTo="/admin/attendance"
          className="lg:col-span-8"
        >
          {widgets.attendanceTrends.length === 0 ? (
            <ChartEmpty text="No attendance records yet." />
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={widgets.attendanceTrends} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_STROKE} vertical={false} />
                <XAxis dataKey="date" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} minTickGap={18} />
                <YAxis tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} width={32} />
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
          )}
        </PanelCard>

        <div className="flex flex-col gap-5 lg:col-span-4">
          <PanelCard
            title="Service Health"
            subtitle="Core infrastructure"
            actionLabel="Monitoring"
            actionTo="/admin/monitoring"
          >
            <div className="divide-y divide-border">
              {widgets.systemStatus.map((s) => {
                const healthy = s.status === 'healthy';
                return (
                  <div key={s.service} className="flex items-center justify-between gap-3 py-2.5">
                    <span className="min-w-0 truncate text-[13px] font-medium text-foreground">{s.service}</span>
                    <Badge variant={healthy ? 'success' : 'destructive'} className="shrink-0 capitalize">
                      {s.status}
                    </Badge>
                  </div>
                );
              })}
            </div>
          </PanelCard>

          <PanelCard
            title="Low Attendance Alerts"
            subtitle="Below 75% threshold"
            actionLabel="Review"
            actionTo="/admin/attendance"
            className="flex-1"
          >
            {widgets.lowAttendanceAlerts.length === 0 ? (
              <div className="flex h-[110px] items-center justify-center rounded-sm border border-dashed border-border bg-secondary/40 px-4 text-center font-mono text-[11.5px] text-muted-foreground">
                All students are currently above 75%.
              </div>
            ) : (
              <div className="max-h-[160px] divide-y divide-border overflow-y-auto scrollbar-hide">
                {widgets.lowAttendanceAlerts.map((a, i) => (
                  <div key={`${a.studentName}-${i}`} className="flex items-center justify-between gap-3 py-2">
                    <span className="min-w-0 truncate text-[13px] font-medium text-foreground">{a.studentName}</span>
                    <Badge variant={a.percentage < 50 ? 'destructive' : 'warning'} className="shrink-0 font-mono tabular-nums">
                      {a.percentage}%
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </PanelCard>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <PanelCard title="Exam Performance" subtitle="Pass vs fail counts" actionLabel="Exams" actionTo="/admin/exams">
          {widgets.examTrends.length === 0 ? (
            <ChartEmpty text="No evaluated exams yet." />
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={widgets.examTrends} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_STROKE} vertical={false} />
                <XAxis dataKey="date" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} minTickGap={18} />
                <YAxis tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} width={32} />
                <Tooltip
                  contentStyle={CHART_TOOLTIP_STYLE}
                  itemStyle={CHART_TOOLTIP_ITEM_STYLE}
                  labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                  cursor={CHART_CURSOR_FILL}
                />
                <Bar dataKey="pass" fill={CHART_PALETTE.emerald} name="Pass" radius={[1, 1, 0, 0]} />
                <Bar dataKey="fail" fill={CHART_PALETTE.vermilion} name="Fail" radius={[1, 1, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </PanelCard>

        <PanelCard
          title="Assignment Submissions"
          subtitle="Submitted vs pending"
          actionLabel="Assignments"
          actionTo="/admin/assignments"
        >
          {widgets.assignmentTrends.length === 0 ? (
            <ChartEmpty text="No assignment activity yet." />
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={widgets.assignmentTrends} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_STROKE} vertical={false} />
                <XAxis dataKey="date" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} minTickGap={18} />
                <YAxis tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} width={32} />
                <Tooltip
                  contentStyle={CHART_TOOLTIP_STYLE}
                  itemStyle={CHART_TOOLTIP_ITEM_STYLE}
                  labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                  cursor={CHART_CURSOR_FILL}
                />
                <Bar dataKey="submitted" fill={CHART_PALETTE.cobalt} name="Submitted" radius={[1, 1, 0, 0]} />
                <Bar dataKey="pending" fill={CHART_PALETTE.amber} name="Pending" radius={[1, 1, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </PanelCard>
      </div>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        <PanelCard title="Institute Composition" subtitle="Records by category">
          {widgets.instituteStats.length === 0 ? (
            <ChartEmpty text="No composition data yet." />
          ) : (
            <div className="space-y-4">
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie
                    data={widgets.instituteStats}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={46}
                    outerRadius={72}
                    paddingAngle={3}
                  >
                    {widgets.instituteStats.map((_, i) => (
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
              <div className="divide-y divide-border border-t border-border">
                {widgets.instituteStats.map((s, idx) => (
                  <div key={s.name} className="flex min-w-0 items-center justify-between gap-2 py-2 text-[12.5px]">
                    <span className="flex min-w-0 items-center gap-2 text-muted-foreground">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-[1px]"
                        style={{ backgroundColor: CHART_SERIES[idx % CHART_SERIES.length] }}
                      />
                      <span className="truncate">{s.name}</span>
                    </span>
                    <span className="shrink-0 font-mono font-medium text-foreground tabular-nums">{s.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </PanelCard>

        <PanelCard title="Upcoming Events" subtitle="Scheduled exams & classes" actionLabel="Calendar" actionTo="/admin/timetable">
          {widgets.upcomingEvents.length === 0 ? (
            <ChartEmpty text="No upcoming events scheduled." />
          ) : (
            <div className="max-h-[260px] divide-y divide-border overflow-y-auto scrollbar-hide">
              {widgets.upcomingEvents.map((e, i) => (
                <div key={`${e.title}-${i}`} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-foreground">{e.title}</p>
                    <p className="mt-0.5 font-mono text-[11px] tabular-nums text-muted-foreground">
                      {formatDate(e.date)} · {formatTime(e.date)}
                    </p>
                  </div>
                  <Badge variant={e.type === 'EXAM' ? 'destructive' : 'secondary'} className="shrink-0">
                    {e.type}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </PanelCard>

        <PanelCard title="Recent Activity" subtitle="Latest system events">
          {widgets.recentActivities.length === 0 ? (
            <ChartEmpty text="No recent activity recorded." />
          ) : (
            <div className="max-h-[260px] divide-y divide-border overflow-y-auto scrollbar-hide">
              {widgets.recentActivities.map((a, i) => (
                <div key={i} className="flex items-baseline justify-between gap-3 py-2.5 text-[13px]">
                  <p className="min-w-0 truncate text-foreground">
                    <span className="font-medium">{a.user}</span>{' '}
                    <span className="text-muted-foreground">
                      {a.action.toLowerCase()} {a.entity}
                    </span>
                  </p>
                  <span className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
                    {formatDate(a.date)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </PanelCard>
      </div>

      <PanelCard
        title="Communication Volume"
        subtitle="Notices & notifications sent over time"
        actionLabel="Notices"
        actionTo="/admin/notices"
      >
        {widgets.communicationTrends.length === 0 ? (
          <ChartEmpty text="No communication data yet." />
        ) : (
          <ResponsiveContainer width="100%" height={210}>
            <LineChart data={widgets.communicationTrends}>
              <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_STROKE} vertical={false} />
              <XAxis dataKey="date" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} minTickGap={18} />
              <YAxis tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} width={28} />
              <Tooltip
                contentStyle={CHART_TOOLTIP_STYLE}
                itemStyle={CHART_TOOLTIP_ITEM_STYLE}
                labelStyle={CHART_TOOLTIP_LABEL_STYLE}
              />
              <Line
                type="monotone"
                dataKey="notices"
                stroke={CHART_PALETTE.cobalt}
                strokeWidth={1.75}
                dot={{ r: 2.5 }}
                name="Notices"
              />
              <Line
                type="monotone"
                dataKey="notifications"
                stroke={CHART_PALETTE.vermilion}
                strokeWidth={1.75}
                dot={{ r: 2.5 }}
                name="Notifications"
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </PanelCard>

      <LiveKitDiagnosticsWidget />
    </div>
  );
}
