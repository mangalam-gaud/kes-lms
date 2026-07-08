import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';
import { Loader2, Users, GraduationCap, BookOpen, Layers, Hash, Video, ClipboardList, FileText, Clock, CheckCircle, Percent, Brain, HardDrive, Activity } from 'lucide-react';
import toast from 'react-hot-toast';
import { formatDate, formatTime } from '../../lib/utils';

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

interface AdminKPIs {
  totalStudents: number; totalTeachers: number; totalCourses: number;
  totalSubjects: number; totalBatches: number; activeLiveClasses: number;
  totalAssignments: number; totalExams: number; averageAttendance: number;
  assignmentSubmissionRate: number; passPercentage: number; aiUsageCount: number;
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

const CHART_COLORS = ['#3b82f6', '#ef4444', '#22c55e', '#f59e0b', '#8b5cf6', '#ec4899'];

export default function AdminDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const json = await fetchApi('/admin');
        if (json.success) setData(json.data);
      } catch (e: any) {
        setError(e.message);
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

  if (error || !data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
        <p className="text-destructive font-medium">{error || 'Failed to load dashboard data'}</p>
        <button className="text-sm text-primary underline" onClick={() => window.location.reload()}>Retry</button>
      </div>
    );
  }

  const { kpis, widgets } = data;

  const kpiCards: { key: string; label: string; value: string | number; icon: any; tooltip?: string }[] = [
    { key: 'totalStudents', label: 'Total Students', value: kpis.totalStudents, icon: Users },
    { key: 'totalTeachers', label: 'Total Teachers', value: kpis.totalTeachers, icon: GraduationCap },
    { key: 'totalCourses', label: 'Total Courses', value: kpis.totalCourses, icon: BookOpen },
    { key: 'totalSubjects', label: 'Total Subjects', value: kpis.totalSubjects, icon: Layers },
    { key: 'totalBatches', label: 'Total Batches', value: kpis.totalBatches, icon: Hash },
    { key: 'activeLiveClasses', label: 'Active Live Classes', value: kpis.activeLiveClasses, icon: Video },
    { key: 'totalAssignments', label: 'Total Assignments', value: kpis.totalAssignments, icon: ClipboardList },
    { key: 'totalExams', label: 'Total Exams', value: kpis.totalExams, icon: FileText },
    { key: 'averageAttendance', label: 'Avg Attendance', value: `${kpis.averageAttendance}%`, icon: Clock },
    { key: 'assignmentSubmissionRate', label: 'Submissions Rate', value: `${kpis.assignmentSubmissionRate}%`, icon: CheckCircle },
    { key: 'passPercentage', label: 'Pass Percentage', value: `${kpis.passPercentage}%`, icon: Percent },
    { key: 'aiUsageCount', label: 'AI Usage', value: kpis.aiUsageCount, icon: Brain },
    { key: 'storageUsage', label: 'Storage Used', value: '—', icon: HardDrive, tooltip: 'Storage tracking pending' },
    { key: 'systemHealth', label: 'System Health', value: widgets.systemStatus.every(s => s.status === 'healthy') ? 'Healthy' : 'Issues Detected', icon: Activity },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Admin Dashboard</h1>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {kpiCards.map(kpi => {
          const Icon = kpi.icon;
          const isHealth = kpi.key === 'systemHealth';
          const isHealthOk = kpi.value === 'Healthy';
          return (
            <Card key={kpi.key} className={isHealth ? (isHealthOk ? 'border-green-300' : 'border-red-300') : ''}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{kpi.label}</CardTitle>
                <Icon className={`h-4 w-4 ${isHealth ? (isHealthOk ? 'text-green-600' : 'text-red-600') : 'text-muted-foreground'}`} />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{kpi.value}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader><CardTitle className="text-base">Attendance Trends (30 days)</CardTitle></CardHeader>
          <CardContent>
            {widgets.attendanceTrends.length === 0 ? (
              <p className="text-sm text-muted-foreground">No attendance data yet</p>
            ) : (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={widgets.attendanceTrends}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} angle={-45} textAnchor="end" height={60} />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="present" fill="#22c55e" name="Present" />
                  <Bar dataKey="absent" fill="#ef4444" name="Absent" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-1">
          <CardHeader><CardTitle className="text-base">Exam Trends</CardTitle></CardHeader>
          <CardContent>
            {widgets.examTrends.length === 0 ? (
              <p className="text-sm text-muted-foreground">No exam data yet</p>
            ) : (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={widgets.examTrends}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} angle={-45} textAnchor="end" height={60} />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="pass" fill="#22c55e" name="Pass" />
                  <Bar dataKey="fail" fill="#ef4444" name="Fail" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-1">
          <CardHeader><CardTitle className="text-base">Assignment Trends</CardTitle></CardHeader>
          <CardContent>
            {widgets.assignmentTrends.length === 0 ? (
              <p className="text-sm text-muted-foreground">No assignment data yet</p>
            ) : (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={widgets.assignmentTrends}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} angle={-45} textAnchor="end" height={60} />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="submitted" fill="#3b82f6" name="Submitted" />
                  <Bar dataKey="pending" fill="#f59e0b" name="Pending" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader><CardTitle className="text-base">Institute Statistics</CardTitle></CardHeader>
          <CardContent>
            {widgets.instituteStats.length === 0 ? (
              <p className="text-sm text-muted-foreground">No data</p>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={widgets.instituteStats} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} label>
                    {widgets.instituteStats.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
            <div className="grid grid-cols-2 gap-2 mt-2">
              {widgets.instituteStats.map((s) => (
                <div key={s.name} className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{s.name}</span>
                  <span className="font-medium">{s.value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Recent Activities</CardTitle></CardHeader>
          <CardContent className="max-h-[250px] overflow-y-auto">
            {widgets.recentActivities.length === 0 ? (
              <p className="text-sm text-muted-foreground">No recent activities</p>
            ) : (
              <div className="space-y-3">
                {widgets.recentActivities.map((a, i) => (
                  <div key={i} className="flex items-start gap-2 text-sm">
                    <div className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="truncate"><span className="font-medium">{a.user}</span> {a.action.toLowerCase()} {a.entity}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(a.date)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Upcoming Events</CardTitle></CardHeader>
          <CardContent className="max-h-[250px] overflow-y-auto">
            {widgets.upcomingEvents.length === 0 ? (
              <p className="text-sm text-muted-foreground">No upcoming events</p>
            ) : (
              <div className="space-y-3">
                {widgets.upcomingEvents.map((e, i) => (
                  <div key={i} className="flex items-start gap-2 text-sm">
                    <Badge variant={e.type === 'EXAM' ? 'destructive' : 'secondary'} className="shrink-0">{e.type}</Badge>
                    <div className="flex-1 min-w-0">
                      <p className="truncate font-medium">{e.title}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(e.date)} {formatTime(e.date)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader><CardTitle className="text-base">Low Attendance Alerts (&lt;75%)</CardTitle></CardHeader>
          <CardContent className="max-h-[250px] overflow-y-auto">
            {widgets.lowAttendanceAlerts.length === 0 ? (
              <p className="text-sm text-muted-foreground">No alerts — all students above 75%</p>
            ) : (
              <div className="space-y-2">
                {widgets.lowAttendanceAlerts.map((a, i) => (
                  <div key={i} className="flex justify-between items-center">
                    <span className="text-sm truncate">{a.studentName}</span>
                    <Badge variant={a.percentage < 50 ? 'destructive' : 'warning'} className="shrink-0">{a.percentage}%</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">System Status</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-3">
              {widgets.systemStatus.map(s => (
                <div key={s.service} className="flex justify-between items-center">
                  <span className="text-sm">{s.service}</span>
                  <Badge className={s.status === 'healthy' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}>
                    {s.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Communication Trends</CardTitle></CardHeader>
          <CardContent>
            {widgets.communicationTrends.length === 0 ? (
              <p className="text-sm text-muted-foreground">No data</p>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={widgets.communicationTrends}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="notices" stroke="#3b82f6" name="Notices" />
                  <Line type="monotone" dataKey="notifications" stroke="#8b5cf6" name="Notifications" />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-1">
          <CardHeader><CardTitle className="text-base">AI Usage Trends</CardTitle></CardHeader>
          <CardContent>
            {widgets.aiUsageTrends.length === 0 ? (
              <p className="text-sm text-muted-foreground">No AI usage yet</p>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={widgets.aiUsageTrends}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="count" stroke="#22c55e" name="Sessions" />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
