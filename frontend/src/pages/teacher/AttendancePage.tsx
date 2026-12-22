import { useState, useEffect } from 'react';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Input } from '../../components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Loader2, Download } from 'lucide-react';
import toast from 'react-hot-toast';
import { DashboardHero } from '@/components/dashboard/DashboardPrimitives';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

interface AttendanceRecord {
  id: string; lectureId: string; studentId: string;
  joinTime: string | null; leaveTime: string | null;
  activeTimeSeconds: number; presenceScore: number; faceScore: number;
  visibilityScore: number; interactionScore: number; finalScore: number;
  isRecovered: boolean; status: string; createdAt: string;
  lecture: { id: string; title: string; scheduledAt: string; subject: { name: string }; batch: { name: string } } | null;
  student: { id: string; firstName: string; lastName: string; studentId: string } | null;
}

const statusVariants: Record<string, 'success' | 'destructive' | 'default' | 'warning' | 'secondary'> = {
  PRESENT: 'success',
  ABSENT: 'destructive',
  RECOVERED: 'default',
  EXCUSED: 'warning',
  LATE: 'warning',
};

export default function TeacherAttendancePage() {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [view, setView] = useState<'records' | 'reports'>('records');
  const limit = 20;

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

  useEffect(() => { fetchRecords(); }, [page, search, statusFilter]);

  return (
    <div className="space-y-6">
      <DashboardHero
        eyebrow="Attendance register"
        title="Attendance"
        description="Inspect learner presence logs, engagement scores, and downloadable cohort reports."
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant={view === 'records' ? 'default' : 'outline'} size="sm" onClick={() => setView('records')}>
              Records
            </Button>
            <Button variant={view === 'reports' ? 'default' : 'outline'} size="sm" onClick={() => setView('reports')}>
              Reports
            </Button>
          </div>
        }
      />

      {view === 'records' && (
        <>
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <Input
              placeholder="Search students..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="w-full sm:max-w-sm"
            />
            <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v === 'all' ? '' : v); setPage(1); }}>
              <SelectTrigger className="w-full sm:w-40"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="PRESENT">Present</SelectItem>
                <SelectItem value="ABSENT">Absent</SelectItem>
                <SelectItem value="RECOVERED">Recovered</SelectItem>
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
                    <TableHead>Batch</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Score</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow><TableCell colSpan={6} className="py-12 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin text-muted-foreground" /></TableCell></TableRow>
                  ) : records.length === 0 ? (
                    <TableRow><TableCell colSpan={6} className="py-12 text-center font-mono text-xs text-muted-foreground">No attendance records</TableCell></TableRow>
                  ) : records.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell>
                        <span className="font-medium text-foreground">{r.student?.firstName} {r.student?.lastName}</span>
                        <span className="block font-mono text-[11px] text-muted-foreground">{r.student?.studentId}</span>
                      </TableCell>
                      <TableCell className="text-[13px]">{r.lecture?.title || '-'}</TableCell>
                      <TableCell className="text-[12.5px] text-muted-foreground">{r.lecture?.batch?.name}</TableCell>
                      <TableCell><Badge variant={statusVariants[r.status] || 'secondary'}>{r.status}</Badge></TableCell>
                      <TableCell className="font-mono font-medium tabular-nums">{r.finalScore}</TableCell>
                      <TableCell className="font-mono text-[12px] text-muted-foreground tabular-nums">{new Date(r.createdAt).toLocaleDateString()}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {total > limit && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
              <p className="font-mono text-[11.5px] text-muted-foreground tabular-nums">{total} total records</p>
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
          <CardHeader className="border-b border-border pb-4">
            <p className="editorial-kicker text-brass">Exports</p>
            <CardTitle>Reports</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 pt-5 sm:max-w-md">
            <Button variant="outline" className="w-full justify-start" onClick={() => window.open(`${API_BASE}/attendance/export?format=csv`, '_blank')}>
              <Download className="h-4 w-4 text-brass" />
              Download CSV Report
            </Button>
            <Button variant="outline" className="w-full justify-start" onClick={() => window.open(`${API_BASE}/attendance/export?format=excel`, '_blank')}>
              <Download className="h-4 w-4 text-brass" />
              Download Excel Report
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
