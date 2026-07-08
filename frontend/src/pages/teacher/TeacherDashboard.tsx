import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';
import { BookOpen, Layers, Calendar, Clock, Users, ClipboardCheck, FileText, TrendingUp, Upload, Brain, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { formatDate } from '../../lib/utils';

const API_BASE = '/api/v1/dashboard';

function getCsrfToken() {
  const match = document.cookie.match(/(?:^|;\s*)csrf-token=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : undefined;
}

async function fetchApi(path: string, options?: RequestInit) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = getCsrfToken();
  if (token) headers['X-CSRF-Token'] = token;
  const res = await fetch(`${API_BASE}${path}`, { credentials: 'include', headers, ...options });
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || 'Request failed');
  return json;
}

interface TeacherKPIs {
  assignedSubjects: number; assignedBatches: number; todayClasses: number;
  upcomingClasses: number; averageAttendance: number; pendingAssignmentReviews: number;
  upcomingExams: number; averageStudentScore: number; totalResourcesUploaded: number; aiUsageCount: number;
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

const CHART_COLORS = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export default function TeacherDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const json = await fetchApi('/teacher');
        if (json.success) setData(json.data);
      } catch (e: any) {
        toast.error('Failed to load dashboard');
      } finally { setLoading(false); }
    })();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
        <p className="text-destructive font-medium">Failed to load dashboard data</p>
        <button className="text-sm text-primary underline" onClick={() => window.location.reload()}>Retry</button>
      </div>
    );
  }

  const { kpis, widgets } = data;

  const kpiCards = [
    { label: 'Assigned Subjects', value: kpis.assignedSubjects, icon: BookOpen },
    { label: 'Assigned Batches', value: kpis.assignedBatches, icon: Layers },
    { label: "Today's Classes", value: kpis.todayClasses, icon: Calendar },
    { label: 'Upcoming Classes', value: kpis.upcomingClasses, icon: Clock },
    { label: 'Avg Attendance', value: `${kpis.averageAttendance}%`, icon: Users },
    { label: 'Pending Reviews', value: kpis.pendingAssignmentReviews, icon: ClipboardCheck },
    { label: 'Upcoming Exams', value: kpis.upcomingExams, icon: FileText },
    { label: 'Avg Student Score', value: `${kpis.averageStudentScore}%`, icon: TrendingUp },
    { label: 'Resources Uploaded', value: kpis.totalResourcesUploaded, icon: Upload },
    { label: 'AI Usage', value: kpis.aiUsageCount, icon: Brain },
  ];

  const assignmentPieData = [
    { name: 'Submitted', value: widgets.assignmentStats.submitted },
    { name: 'Pending', value: widgets.assignmentStats.pending },
    { name: 'Late', value: widgets.assignmentStats.late },
  ].filter(d => d.value > 0);

  const resourcePieData = widgets.resourceAnalytics.byType.filter(d => d.count > 0);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Teacher Dashboard</h1>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {kpiCards.map(kpi => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{kpi.label}</CardTitle>
                <Icon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{kpi.value}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader><CardTitle className="text-base">Today's Schedule</CardTitle></CardHeader>
          <CardContent className="max-h-[300px] overflow-y-auto">
            {widgets.todaySchedule.length === 0 ? (
              <p className="text-sm text-muted-foreground">No classes scheduled today</p>
            ) : (
              <div className="space-y-3">
                {widgets.todaySchedule.map((s, i) => (
                  <div key={i} className="flex items-start gap-3 border-l-2 border-primary pl-3">
                    <div className="flex-1">
                      <p className="text-sm font-medium">{s.title}</p>
                      <p className="text-xs text-muted-foreground">{s.batch}</p>
                    </div>
                    <Badge variant="outline" className="shrink-0">{s.time}</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Attendance Trends</CardTitle></CardHeader>
          <CardContent>
            {widgets.attendanceTrends.length === 0 ? (
              <p className="text-sm text-muted-foreground">No attendance data yet</p>
            ) : (
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={widgets.attendanceTrends}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="present" stroke="#22c55e" name="Present" />
                  <Line type="monotone" dataKey="absent" stroke="#ef4444" name="Absent" />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Assignment Stats</CardTitle></CardHeader>
          <CardContent>
            {assignmentPieData.length === 0 ? (
              <p className="text-sm text-muted-foreground">No assignments</p>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={assignmentPieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} label>
                    {assignmentPieData.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
            <div className="grid grid-cols-3 gap-2 mt-2 text-center text-sm">
              <div><p className="font-medium">{widgets.assignmentStats.submitted}</p><p className="text-xs text-muted-foreground">Submitted</p></div>
              <div><p className="font-medium">{widgets.assignmentStats.pending}</p><p className="text-xs text-muted-foreground">Pending</p></div>
              <div><p className="font-medium">{widgets.assignmentStats.late}</p><p className="text-xs text-muted-foreground">Late</p></div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader><CardTitle className="text-base">Exam Stats</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div><p className="text-2xl font-bold">{widgets.examStats.total}</p><p className="text-xs text-muted-foreground">Total</p></div>
              <div><p className="text-2xl font-bold text-green-600">{widgets.examStats.passCount}</p><p className="text-xs text-muted-foreground">Pass</p></div>
              <div><p className="text-2xl font-bold text-red-600">{widgets.examStats.failCount}</p><p className="text-xs text-muted-foreground">Fail</p></div>
            </div>
            <div className="mt-4 text-center">
              <p className="text-sm text-muted-foreground">Average Score</p>
              <p className="text-lg font-bold">{widgets.examStats.averageScore}%</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Student Performance</CardTitle></CardHeader>
          <CardContent className="max-h-[250px] overflow-y-auto">
            {widgets.studentPerformance.length === 0 ? (
              <p className="text-sm text-muted-foreground">No performance data</p>
            ) : (
              <div className="space-y-2">
                {widgets.studentPerformance.map((s, i) => (
                  <div key={i} className="flex justify-between items-center text-sm">
                    <span className="truncate">{s.studentName}</span>
                    <Badge variant={s.averageScore >= 75 ? 'default' : s.averageScore >= 50 ? 'secondary' : 'destructive'}>{s.averageScore}%</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Resource Analytics</CardTitle></CardHeader>
          <CardContent>
            {resourcePieData.length === 0 ? (
              <p className="text-sm text-muted-foreground">No resources</p>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={resourcePieData} dataKey="count" nameKey="type" cx="50%" cy="50%" outerRadius={70} label>
                    {resourcePieData.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
            <p className="text-center text-sm mt-2">Total: <span className="font-bold">{widgets.resourceAnalytics.total}</span></p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">Recent Notices</CardTitle></CardHeader>
          <CardContent className="max-h-[250px] overflow-y-auto">
            {widgets.recentNotices.length === 0 ? (
              <p className="text-sm text-muted-foreground">No notices</p>
            ) : (
              <div className="space-y-2">
                {widgets.recentNotices.map((n, i) => (
                  <div key={i} className="flex justify-between items-center text-sm">
                    <span className="truncate">{n.title}</span>
                    <span className="text-xs text-muted-foreground shrink-0">{formatDate(n.date)}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Upcoming Deadlines</CardTitle></CardHeader>
          <CardContent className="max-h-[250px] overflow-y-auto">
            {widgets.upcomingDeadlines.length === 0 ? (
              <p className="text-sm text-muted-foreground">No upcoming deadlines</p>
            ) : (
              <div className="space-y-3">
                {widgets.upcomingDeadlines.map((d, i) => (
                  <div key={i} className="flex items-start gap-2 text-sm">
                    <Badge variant={d.type === 'EXAM' ? 'destructive' : 'default'} className="shrink-0">{d.type}</Badge>
                    <div className="flex-1 min-w-0">
                      <p className="truncate font-medium">{d.title}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(d.dueDate)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
