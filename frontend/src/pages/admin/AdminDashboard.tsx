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
  GraduationCap,
  BookOpen,
  Layers,
  Hash,
  Video,
  ClipboardList,
  FileText,
  Clock,
  CheckCircle,
  Percent,
  Activity,
  UserPlus,
  Calendar,
  Megaphone,
  ShieldCheck,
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
  type MetricTone,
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

  const kpiCards: ReadonlyArray<{
    key: string;
    label: string;
    value: string | number;
    icon: typeof Users;
    tone: MetricTone;
  }> = [
    { key: 'students', label: 'Total Students', value: kpis.totalStudents, icon: Users, tone: 'brass' },
    { key: 'teachers', label: 'Faculty Members', value: kpis.totalTeachers, icon: GraduationCap, tone: 'default' },
    { key: 'courses', label: 'Courses', value: kpis.totalCourses, icon: BookOpen, tone: 'default' },
    { key: 'subjects', label: 'Subjects', value: kpis.totalSubjects, icon: Layers, tone: 'default' },
    { key: 'batches', label: 'Active Batches', value: kpis.totalBatches, icon: Hash, tone: 'default' },
    { key: 'live', label: 'Live Classes', value: kpis.activeLiveClasses, icon: Video, tone: kpis.activeLiveClasses > 0 ? 'emerald' : 'default' },
    { key: 'attendance', label: 'Avg Attendance', value: `${kpis.averageAttendance}%`, icon: Clock, tone: kpis.averageAttendance >= 75 ? 'emerald' : 'warning' },
    { key: 'submissions', label: 'Submission Rate', value: `${kpis.assignmentSubmissionRate}%`, icon: CheckCircle, tone: 'sapphire' },
    { key: 'pass', label: 'Pass Rate', value: `${kpis.passPercentage}%`, icon: Percent, tone: kpis.passPercentage >= 60 ? 'emerald' : 'warning' },
    { key: 'assignments', label: 'Assignments', value: kpis.totalAssignments, icon: ClipboardList, tone: 'default' },
    { key: 'exams', label: 'Examinations', value: kpis.totalExams, icon: FileText, tone: 'default' },
    {
      key: 'health',
      label: 'Platform Status',
      value: allServicesHealthy ? 'Healthy' : 'Attention',
      icon: Activity,
      tone: allServicesHealthy ? 'emerald' : 'danger',
    },
  ];

  return (
    <div className="space-y-6">
      <DashboardHero
        eyebrow="K.E.S. Shroff College · Administrator"
        title="Campus operations overview"
        description="Monitor enrollment, attendance health, examination performance, and daily academic activity from one console."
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
              to="/admin/notices"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              <Megaphone className="h-4 w-4" />
              <span>Post notice</span>
            </Link>
          </div>
        }
      />

      {/* Quick Actions */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <QuickActionCard
          title="Manage students"
          description="Profiles, batches & imports"
          to="/admin/students"
          icon={UserPlus}
        />
        <QuickActionCard
          title="Schedule lectures"
          description="Live classes & sessions"
          to="/admin/lectures"
          icon={Video}
        />
        <QuickActionCard
          title="Timetable"
          description="Weekly slots & rooms"
          to="/admin/timetable"
          icon={Calendar}
        />
        <QuickActionCard
          title="Security & audit"
          description="Sessions & access logs"
          to="/admin/security"
          icon={ShieldCheck}
        />
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-6">
        {kpiCards.map((kpi) => (
          <MetricTile
            key={kpi.key}
            label={kpi.label}
            value={kpi.value}
            icon={kpi.icon}
            tone={kpi.tone}
          />
        ))}
      </div>

      {/* Primary Charts */}
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        <PanelCard title="Attendance Trends" subtitle="Last 30 days" actionLabel="Open" actionTo="/admin/attendance">
          {widgets.attendanceTrends.length === 0 ? (
            <ChartEmpty text="No attendance records yet." />
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={widgets.attendanceTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_STROKE} vertical={false} />
                <XAxis dataKey="date" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} minTickGap={18} />
                <YAxis tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} width={32} />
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

        <PanelCard title="Exam Performance" subtitle="Pass vs fail counts" actionLabel="Open" actionTo="/admin/exams">
          {widgets.examTrends.length === 0 ? (
            <ChartEmpty text="No evaluated exams yet." />
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={widgets.examTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_STROKE} vertical={false} />
                <XAxis dataKey="date" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} minTickGap={18} />
                <YAxis tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} width={32} />
                <Tooltip
                  contentStyle={CHART_TOOLTIP_STYLE}
                  itemStyle={CHART_TOOLTIP_ITEM_STYLE}
                  labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                  cursor={CHART_CURSOR_FILL}
                />
                <Bar dataKey="pass" fill={CHART_PALETTE.sapphire} name="Pass" radius={[5, 5, 0, 0]} />
                <Bar dataKey="fail" fill={CHART_PALETTE.burgundy} name="Fail" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </PanelCard>

        <PanelCard title="Assignment Submissions" subtitle="Submitted vs pending" actionLabel="Open" actionTo="/admin/assignments">
          {widgets.assignmentTrends.length === 0 ? (
            <ChartEmpty text="No assignment activity yet." />
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={widgets.assignmentTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_STROKE} vertical={false} />
                <XAxis dataKey="date" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} minTickGap={18} />
                <YAxis tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} width={32} />
                <Tooltip
                  contentStyle={CHART_TOOLTIP_STYLE}
                  itemStyle={CHART_TOOLTIP_ITEM_STYLE}
                  labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                  cursor={CHART_CURSOR_FILL}
                />
                <Bar dataKey="submitted" fill={CHART_PALETTE.brass} name="Submitted" radius={[5, 5, 0, 0]} />
                <Bar dataKey="pending" fill={CHART_PALETTE.terracotta} name="Pending" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </PanelCard>
      </div>

      {/* Operations Row */}
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        <PanelCard title="Institute Composition" subtitle="Records by category">
          {widgets.instituteStats.length === 0 ? (
            <ChartEmpty text="No composition data yet." />
          ) : (
            <div className="space-y-4">
              <ResponsiveContainer width="100%" height={190}>
                <PieChart>
                  <Pie
                    data={widgets.instituteStats}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={76}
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
              <div className="grid grid-cols-1 gap-2 min-[380px]:grid-cols-2 sm:gap-2.5">
                {widgets.instituteStats.map((s, idx) => (
                  <div
                    key={s.name}
                    className="flex min-w-0 items-center justify-between gap-2 rounded-lg border border-border bg-secondary/40 px-3 py-2 text-xs"
                  >
                    <span className="flex min-w-0 items-center gap-2 text-muted-foreground">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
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

        <PanelCard title="Low Attendance Alerts" subtitle="Below 75% threshold" actionLabel="Review" actionTo="/admin/attendance">
          {widgets.lowAttendanceAlerts.length === 0 ? (
            <div className="flex h-[220px] items-center justify-center rounded-lg border border-dashed border-[#15803d]/30 bg-[#15803d]/5 px-4 text-center text-xs text-[#15803d] dark:text-[#4ade80]">
              All students are currently above the 75% threshold.
            </div>
          ) : (
            <div className="max-h-[260px] space-y-2.5 overflow-y-auto scrollbar-hide">
              {widgets.lowAttendanceAlerts.map((a, i) => (
                <div
                  key={`${a.studentName}-${i}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-secondary/40 px-3.5 py-2.5"
                >
                  <span className="min-w-0 truncate text-sm font-medium text-foreground">{a.studentName}</span>
                  <Badge variant={a.percentage < 50 ? 'destructive' : 'warning'} className="shrink-0 font-mono tabular-nums">
                    {a.percentage}%
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </PanelCard>

        <PanelCard title="Upcoming Events" subtitle="Scheduled exams & classes" actionLabel="Calendar" actionTo="/admin/timetable">
          {widgets.upcomingEvents.length === 0 ? (
            <ChartEmpty text="No upcoming events scheduled." />
          ) : (
            <div className="max-h-[260px] space-y-2.5 overflow-y-auto scrollbar-hide">
              {widgets.upcomingEvents.map((e, i) => (
                <div
                  key={`${e.title}-${i}`}
                  className="flex items-start justify-between gap-3 rounded-xl border border-border bg-secondary/40 px-3.5 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{e.title}</p>
                    <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                      {formatDate(e.date)} · {formatTime(e.date)}
                    </p>
                  </div>
                  <Badge variant={e.type === 'EXAM' ? 'destructive' : 'default'} className="shrink-0">{e.type}</Badge>
                </div>
              ))}
            </div>
          )}
        </PanelCard>
      </div>

      {/* Bottom Telemetry Row */}
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        <PanelCard title="Recent Activity" subtitle="Latest system events">
          {widgets.recentActivities.length === 0 ? (
            <ChartEmpty text="No recent activity recorded." />
          ) : (
            <div className="max-h-[220px] space-y-3 overflow-y-auto scrollbar-hide">
              {widgets.recentActivities.map((a, i) => (
                <div key={i} className="flex items-start gap-3 text-sm">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-foreground sm:truncate">
                      <span className="font-medium">{a.user}</span>{' '}
                      <span className="text-muted-foreground">{a.action.toLowerCase()} {a.entity}</span>
                    </p>
                    <p className="font-mono text-[11px] text-muted-foreground">{formatDate(a.date)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </PanelCard>

        <PanelCard title="Communication Volume" subtitle="Notices & notifications" actionLabel="Notices" actionTo="/admin/notices">
          {widgets.communicationTrends.length === 0 ? (
            <ChartEmpty text="No communication data yet." />
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={widgets.communicationTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_STROKE} vertical={false} />
                <XAxis dataKey="date" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} minTickGap={18} />
                <YAxis tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} width={28} />
                <Tooltip
                  contentStyle={CHART_TOOLTIP_STYLE}
                  itemStyle={CHART_TOOLTIP_ITEM_STYLE}
                  labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                />
                <Line type="monotone" dataKey="notices" stroke={CHART_PALETTE.sapphire} strokeWidth={2} dot={{ r: 3 }} name="Notices" />
                <Line type="monotone" dataKey="notifications" stroke={CHART_PALETTE.brass} strokeWidth={2} dot={{ r: 3 }} name="Notifications" />
              </LineChart>
            </ResponsiveContainer>
          )}
        </PanelCard>

        <PanelCard title="Service Health" subtitle="Core dependencies" actionLabel="Monitoring" actionTo="/admin/monitoring">
          <div className="space-y-2.5">
            {widgets.systemStatus.map((s) => {
              const healthy = s.status === 'healthy';
              return (
                <div
                  key={s.service}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-secondary/40 px-3.5 py-2.5"
                >
                  <span className="min-w-0 truncate text-sm font-medium text-foreground">{s.service}</span>
                  <Badge variant={healthy ? 'success' : 'destructive'} className="shrink-0 capitalize">
                    {s.status}
                  </Badge>
                </div>
              );
            })}
          </div>
        </PanelCard>
      </div>
    </div>
  );
}
