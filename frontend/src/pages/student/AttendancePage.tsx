import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

interface AttendanceRecord {
  id: string; lectureId: string; studentId: string;
  joinTime: string | null; leaveTime: string | null;
  activeTimeSeconds: number; presenceScore: number; faceScore: number;
  visibilityScore: number; interactionScore: number; finalScore: number;
  isRecovered: boolean; status: string; createdAt: string;
  lecture: { id: string; title: string; scheduledAt: string; subject: { name: string }; batch: { name: string } } | null;
}

interface StudentAnalytics {
  total: number; present: number; absent: number; recovered: number; excused: number;
  presentPercentage: number; recent: AttendanceRecord[];
}

interface RecoveryOpportunity {
  id: string; lectureId: string; isRecovered: boolean;
  lecture: { id: string; title: string; scheduledAt: string; recording: { id: string; status: string; duration: number | null } | null };
}

export default function StudentAttendancePage() {
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState<StudentAnalytics | null>(null);
  const [opportunities, setOpportunities] = useState<RecoveryOpportunity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetch(`${API_BASE}/attendance/my/analytics`, { credentials: 'include' }).then((r) => r.json()),
      fetch(`${API_BASE}/attendance/my/recovery-opportunities`, { credentials: 'include' }).then((r) => r.json()),
    ])
      .then(([a, o]) => {
        if (a.success) setAnalytics(a.data);
        if (o.success) setOpportunities(o.data || []);
      })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, []);

  const statusVariant = (status: string): 'success' | 'destructive' | 'warning' | 'secondary' => {
    if (status === 'PRESENT') return 'success';
    if (status === 'ABSENT') return 'destructive';
    if (status === 'RECOVERED' || status === 'EXCUSED' || status === 'LATE') return 'warning';
    return 'secondary';
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-16">
        <Loader2 className="h-6 w-6 animate-spin text-brass" />
        <p className="editorial-kicker text-muted-foreground">Loading attendance register</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="space-y-1.5 border-b border-foreground/15 pb-5">
        <p className="editorial-kicker flex items-center gap-2 text-brass">
          <span className="inline-block h-px w-5 bg-brass" aria-hidden="true" />
          <span>Attendance register</span>
        </p>
        <h1 className="font-display text-[30px] font-medium leading-[1.08] tracking-[-0.025em] text-foreground sm:text-[34px]">
          My Attendance
        </h1>
        <p className="text-[13.5px] text-muted-foreground">
          Presence standing across live sessions and recording recovery opportunities.
        </p>
      </div>

      {analytics && (
        <div className="grid divide-y divide-border border-b border-foreground/15 sm:grid-cols-2 sm:divide-y-0 md:grid-cols-4 md:divide-x">
          {[
            {
              label: 'Attendance rate',
              value: `${analytics.presentPercentage}%`,
              tone: analytics.presentPercentage >= 75 ? 'text-pine-600 dark:text-pine-300' : 'text-oxblood-600 dark:text-oxblood-300',
              hint: analytics.presentPercentage >= 75 ? 'Meets 75% standing' : 'Below 75% requirement',
            },
            { label: 'Present', value: analytics.present, tone: 'text-pine-700 dark:text-pine-300', hint: 'Sessions attended' },
            { label: 'Absent', value: analytics.absent, tone: 'text-oxblood-600 dark:text-oxblood-300', hint: 'Missed sessions' },
            { label: 'Recovered', value: analytics.recovered, tone: 'text-brass-600 dark:text-brass-300', hint: 'Via recording' },
          ].map((item, idx) => (
            <div
              key={item.label}
              className={`px-5 py-4 ${idx % 2 === 1 ? 'sm:border-l sm:border-border md:border-l-0' : ''} ${idx >= 2 ? 'sm:border-t sm:border-border md:border-t-0' : ''}`}
            >
              <p className="editorial-kicker text-muted-foreground">{item.label}</p>
              <p className={`mt-2 font-display text-[34px] font-medium leading-none tabular-nums ${item.tone}`}>
                {item.value}
              </p>
              <p className="mt-1.5 font-mono text-[11px] text-muted-foreground">{item.hint}</p>
            </div>
          ))}
        </div>
      )}

      {opportunities.length > 0 && (
        <Card>
          <CardHeader className="border-b border-border pb-4">
            <CardTitle>Recovery Opportunities</CardTitle>
            <p className="text-[13px] text-muted-foreground">
              You missed these classes. Watch the archived recording to recover attendance standing.
            </p>
          </CardHeader>
          <CardContent className="p-0 sm:p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Lecture</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {opportunities.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell className="font-medium text-foreground">{o.lecture?.title || '—'}</TableCell>
                    <TableCell className="font-mono text-[12px] text-muted-foreground tabular-nums">
                      {o.lecture?.scheduledAt ? new Date(o.lecture.scheduledAt).toLocaleDateString() : '—'}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="outline" onClick={() => navigate('/student/recordings')}>
                        Watch Recording
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {analytics?.recent && analytics.recent.length > 0 && (
        <Card>
          <CardHeader className="border-b border-border pb-4">
            <CardTitle>Recent Attendance</CardTitle>
          </CardHeader>
          <CardContent className="p-0 sm:p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Lecture</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Score</TableHead>
                  <TableHead>Recovered</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {analytics.recent.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium text-foreground">{r.lecture?.title || '—'}</TableCell>
                    <TableCell className="text-muted-foreground">{r.lecture?.subject?.name}</TableCell>
                    <TableCell><Badge variant={statusVariant(r.status)}>{r.status}</Badge></TableCell>
                    <TableCell className="font-mono text-[12px] tabular-nums">{r.finalScore}</TableCell>
                    <TableCell className="font-mono text-[12px] text-muted-foreground">{r.isRecovered ? 'Yes' : 'No'}</TableCell>
                    <TableCell className="font-mono text-[12px] text-muted-foreground tabular-nums">{new Date(r.createdAt).toLocaleDateString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
