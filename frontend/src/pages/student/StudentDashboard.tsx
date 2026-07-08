import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { Clock, ClipboardList, CheckCircle, FileText, TrendingUp, Video, Download, Bell, Brain, Loader2, Calendar } from 'lucide-react';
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

interface StudentKPIs {
  attendancePercentage: number; assignmentsPending: number; assignmentsCompleted: number;
  upcomingExams: number; averageScore: number; recordedLecturesAvailable: number;
  downloadedResources: number; recentNotifications: number; aiQuestionsAsked: number;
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

  useEffect(() => {
    (async () => {
      try {
        const json = await fetchApi('/student');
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
    { label: 'Attendance', value: `${kpis.attendancePercentage}%`, icon: Clock, color: kpis.attendancePercentage >= 75 ? 'text-green-600' : 'text-red-600' },
    { label: 'Assignments Pending', value: kpis.assignmentsPending, icon: ClipboardList, color: kpis.assignmentsPending > 0 ? 'text-orange-600' : '' },
    { label: 'Assignments Done', value: kpis.assignmentsCompleted, icon: CheckCircle, color: 'text-green-600' },
    { label: 'Upcoming Exams', value: kpis.upcomingExams, icon: FileText },
    { label: 'Average Score', value: `${kpis.averageScore}%`, icon: TrendingUp, color: kpis.averageScore >= 60 ? 'text-green-600' : 'text-orange-600' },
    { label: 'Recorded Lectures', value: kpis.recordedLecturesAvailable, icon: Video },
    { label: 'Downloads', value: kpis.downloadedResources, icon: Download },
    { label: 'Notifications', value: kpis.recentNotifications, icon: Bell },
    { label: 'AI Questions', value: kpis.aiQuestionsAsked, icon: Brain },
  ];

  const now = new Date();

  const attendanceTrendData = widgets.attendanceTrends
    .filter(a => a.status)
    .reduce<{ date: string; present: number; absent: number }[]>((acc, a) => {
      const existing = acc.find(x => x.date === a.date);
      if (existing) {
        if (a.status === 'PRESENT') existing.present++;
        else existing.absent++;
      } else {
        acc.push({ date: a.date, present: a.status === 'PRESENT' ? 1 : 0, absent: a.status === 'ABSENT' ? 1 : 0 });
      }
      return acc;
    }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Student Dashboard</h1>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {kpiCards.map(kpi => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{kpi.label}</CardTitle>
                <Icon className={`h-4 w-4 ${kpi.color || 'text-muted-foreground'}`} />
              </CardHeader>
              <CardContent>
                <p className={`text-2xl font-bold ${kpi.color || ''}`}>{kpi.value}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader><CardTitle className="text-base">Today's Classes</CardTitle></CardHeader>
          <CardContent>
            {widgets.todayClasses.length === 0 ? (
              <p className="text-sm text-muted-foreground">No classes today</p>
            ) : (
              <div className="space-y-3">
                {widgets.todayClasses.map((c, i) => (
                  <div key={i} className="flex items-start gap-3 border-l-2 border-primary pl-3">
                    <div className="flex-1">
                      <p className="text-sm font-medium">{c.title}</p>
                      <p className="text-xs text-muted-foreground">{c.subject}</p>
                    </div>
                    <Badge variant="outline" className="shrink-0">{c.time}</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Upcoming Classes</CardTitle></CardHeader>
          <CardContent className="max-h-[250px] overflow-y-auto">
            {widgets.upcomingClasses.length === 0 ? (
              <p className="text-sm text-muted-foreground">No upcoming classes</p>
            ) : (
              <div className="space-y-3">
                {widgets.upcomingClasses.map((c, i) => (
                  <div key={i} className="flex items-start gap-3 border-l-2 border-blue-300 pl-3">
                    <div className="flex-1">
                      <p className="text-sm font-medium">{c.title}</p>
                      <p className="text-xs text-muted-foreground">{c.subject}</p>
                    </div>
                    <Badge variant="secondary" className="shrink-0">{c.time}</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Attendance Trends</CardTitle></CardHeader>
          <CardContent>
            {attendanceTrendData.length === 0 ? (
              <p className="text-sm text-muted-foreground">No attendance data yet</p>
            ) : (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={attendanceTrendData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="present" fill="#22c55e" name="Present" />
                  <Bar dataKey="absent" fill="#ef4444" name="Absent" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader><CardTitle className="text-base">Assignment Deadlines</CardTitle></CardHeader>
          <CardContent className="max-h-[250px] overflow-y-auto">
            {widgets.assignmentDeadlines.length === 0 ? (
              <p className="text-sm text-muted-foreground">No assignments</p>
            ) : (
              <div className="space-y-3">
                {widgets.assignmentDeadlines.map((a, i) => {
                  const isOverdue = a.dueDate < now.toISOString() && a.status === 'PENDING';
                  return (
                    <div key={i} className="flex items-start gap-2 text-sm">
                      <Badge className={a.status === 'COMPLETED' ? 'bg-green-100 text-green-800' : isOverdue ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'}>{a.status === 'COMPLETED' ? 'Done' : isOverdue ? 'Overdue' : 'Pending'}</Badge>
                      <div className="flex-1 min-w-0">
                        <p className="truncate font-medium">{a.title}</p>
                        <p className="text-xs text-muted-foreground">{formatDate(a.dueDate)}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Exam Calendar</CardTitle></CardHeader>
          <CardContent className="max-h-[250px] overflow-y-auto">
            {widgets.examCalendar.length === 0 ? (
              <p className="text-sm text-muted-foreground">No exams scheduled</p>
            ) : (
              <div className="space-y-3">
                {widgets.examCalendar.map((e, i) => (
                  <div key={i} className="flex items-start gap-2 text-sm">
                    <Calendar className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="truncate font-medium">{e.title}</p>
                      <p className="text-xs text-muted-foreground">{e.subject} — {formatDate(e.date)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Learning Progress</CardTitle></CardHeader>
          <CardContent className="max-h-[250px] overflow-y-auto">
            {widgets.learningProgress.length === 0 ? (
              <p className="text-sm text-muted-foreground">No progress data</p>
            ) : (
              <div className="space-y-3">
                {widgets.learningProgress.map((p, i) => {
                  const pct = p.total > 0 ? Math.round((p.completed / p.total) * 100) : 0;
                  return (
                    <div key={i}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="truncate">{p.subject}</span>
                        <span className="text-xs text-muted-foreground">{p.completed}/{p.total}</span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div className="bg-primary h-2 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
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
          <CardHeader><CardTitle className="text-base">Study Analytics</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-2xl font-bold">{widgets.studyAnalytics.totalStudyHours}</p>
                <p className="text-xs text-muted-foreground">Study Hours</p>
              </div>
              <div>
                <p className="text-2xl font-bold">{widgets.studyAnalytics.completedResources}</p>
                <p className="text-xs text-muted-foreground">Resources Done</p>
              </div>
              <div>
                <p className="text-2xl font-bold">{widgets.studyAnalytics.quizScores.length}</p>
                <p className="text-xs text-muted-foreground">Quizzes Taken</p>
              </div>
            </div>
            {widgets.studyAnalytics.quizScores.length > 0 && (
              <div className="mt-4">
                <ResponsiveContainer width="100%" height={150}>
                  <LineChart data={widgets.studyAnalytics.quizScores.map((s, i) => ({ quiz: `Q${i + 1}`, score: s }))}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="quiz" tick={{ fontSize: 10 }} />
                    <YAxis domain={[0, 100]} />
                    <Tooltip />
                    <Line type="monotone" dataKey="score" stroke="#3b82f6" name="Score" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
