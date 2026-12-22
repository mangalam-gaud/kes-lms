import { useState, useEffect } from 'react';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Input } from '../../components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

interface AttendanceRecord {
  id: string; lectureId: string; studentId: string;
  joinTime: string | null; leaveTime: string | null;
  activeTimeSeconds: number; presenceScore: number; faceScore: number;
  visibilityScore: number; interactionScore: number; finalScore: number;
  heartbeatCount: number; reconnectionCount: number;
  isRecovered: boolean; status: string; createdAt: string;
  lecture: { id: string; title: string; scheduledAt: string; subject: { name: string }; teacher: { firstName: string; lastName: string }; batch: { name: string } } | null;
  student: { id: string; firstName: string; lastName: string; studentId: string } | null;
}

interface AnalyticsData {
  total: number; present: number; absent: number; recovered: number; excused: number;
  presentPercentage: number; absentPercentage: number; recoveryPercentage: number;
  averageFinalScore: number; todayTotal: number; todayPresent: number;
}

export default function AdminAttendancePage() {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [view, setView] = useState<'analytics' | 'records' | 'reports'>('analytics');
  const limit = 20;

  function fetchAnalytics() {
    fetch(`${API_BASE}/attendance/analytics`, { credentials: 'include' })
      .then(async (r) => { const j = await r.json(); if (r.ok) setAnalytics(j.data); })
      .catch(() => {});
  }

  function fetchRecords() {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (search) params.set('search', search);
    if (statusFilter) params.set('status', statusFilter);
    fetch(`${API_BASE}/attendance?${params}`, { credentials: 'include' })
      .then(async (r) => { const j = await r.json(); if (r.ok) { setRecords(j.data || []); setTotal(j.meta?.total || 0); } })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => { fetchAnalytics(); }, []);
  useEffect(() => { if (view !== 'analytics') fetchRecords(); }, [page, search, statusFilter, view]);

  const statusColors: Record<string, string> = {
    PRESENT: 'bg-pine-600/10 text-pine-700 dark:bg-pine-400/15 dark:text-pine-300 border border-pine-600/25',
    ABSENT: 'bg-oxblood-500/10 text-oxblood-600 dark:bg-oxblood-400/15 dark:text-oxblood-300 border border-oxblood-500/25',
    RECOVERED: 'bg-primary-soft text-primary-soft-foreground border border-primary/25',
    EXCUSED: 'bg-brass-500/15 text-brass-700 dark:bg-brass-400/15 dark:text-brass-300 border border-brass-500/30',
    LATE: 'bg-brass-500/15 text-brass-700 dark:bg-brass-400/15 dark:text-brass-300 border border-brass-500/30',
  };

  const MetricCell = ({ title, value, sub }: { title: string; value: string | number; sub?: string }) => (
    <div className="flex flex-col justify-between gap-2 px-5 py-4">
      <span className="editorial-kicker text-muted-foreground">{title}</span>
      <div>
        <div className="font-display text-[32px] font-medium leading-none tabular-nums text-foreground">{value}</div>
        {sub && <p className="mt-1 font-mono text-[11px] text-muted-foreground">{sub}</p>}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-foreground/15 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="editorial-kicker text-brass flex items-center gap-2">
            <span className="inline-block h-px w-5 bg-brass" aria-hidden="true" />
            <span>Academic compliance · Register</span>
          </p>
          <h1 className="font-display text-[30px] font-medium leading-[1.1] tracking-[-0.025em] text-foreground sm:text-[34px]">
            Attendance
          </h1>
        </div>
        <div className="flex w-fit divide-x divide-border rounded-sm border border-border bg-card">
          {([
            ['analytics', 'Dashboard'],
            ['records', 'Records'],
            ['reports', 'Reports'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setView(key)}
              className={`px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.08em] transition-colors ${view === key ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {view === 'analytics' && analytics && (
        <div className="space-y-5">
          <div className="grid divide-y divide-border rounded-sm border border-border bg-card min-[360px]:grid-cols-2 md:grid-cols-4 md:divide-x md:divide-y-0">
            <MetricCell title="Total records" value={analytics.total} />
            <MetricCell title="Present" value={`${analytics.presentPercentage}%`} sub={`${analytics.present} students`} />
            <MetricCell title="Absent" value={`${analytics.absentPercentage}%`} sub={`${analytics.absent} students`} />
            <MetricCell title="Recovered" value={`${analytics.recoveryPercentage}%`} sub={`${analytics.recovered} students`} />
          </div>
          <div className="grid divide-y divide-border border-b border-foreground/15 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <MetricCell title="Average final score" value={analytics.averageFinalScore} />
            <MetricCell title="Today's total" value={analytics.todayTotal} />
            <MetricCell title="Today's present" value={analytics.todayPresent} />
          </div>
        </div>
      )}

      {view === 'records' && (
        <>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Input placeholder="Search students, lectures..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="w-full sm:max-w-sm" />
            <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v === 'all' ? '' : v); setPage(1); }}>
              <SelectTrigger className="w-full sm:w-36"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="PRESENT">Present</SelectItem>
                <SelectItem value="ABSENT">Absent</SelectItem>
                <SelectItem value="RECOVERED">Recovered</SelectItem>
                <SelectItem value="EXCUSED">Excused</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>Lecture</TableHead>
                    <TableHead>Subject / Batch</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Score</TableHead>
                    <TableHead>Recovered</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow><TableCell colSpan={7} className="text-center py-12"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></TableCell></TableRow>
                  ) : records.length === 0 ? (
                    <TableRow><TableCell colSpan={7} className="text-center py-12 text-muted-foreground">No attendance records</TableCell></TableRow>
                  ) : records.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell><span className="font-medium">{r.student?.firstName} {r.student?.lastName}</span><span className="block text-xs text-muted-foreground">{r.student?.studentId}</span></TableCell>
                      <TableCell className="text-sm">{r.lecture?.title || '-'}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{r.lecture?.subject?.name} / {r.lecture?.batch?.name}</TableCell>
                      <TableCell><Badge className={statusColors[r.status] || 'bg-secondary text-muted-foreground border border-border'}>{r.status}</Badge></TableCell>
                      <TableCell>{r.finalScore}</TableCell>
                      <TableCell>{r.isRecovered ? 'Yes' : 'No'}</TableCell>
                      <TableCell className="text-xs">{new Date(r.createdAt).toLocaleDateString()}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {total > limit && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-muted-foreground">{total} total records</p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
                <Button variant="outline" size="sm" disabled={page * limit >= total} onClick={() => setPage(page + 1)}>Next</Button>
              </div>
            </div>
          )}
        </>
      )}

      {view === 'reports' && (
        <Card>
          <CardHeader><CardTitle>Attendance Reports</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            <Button variant="outline" className="w-full justify-start" onClick={() => window.open(`${API_BASE}/attendance/reports?format=csv`, '_blank')}>Download CSV Report</Button>
            <Button variant="outline" className="w-full justify-start" onClick={() => window.open(`${API_BASE}/attendance/reports?format=excel`, '_blank')}>Download Excel Report</Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
