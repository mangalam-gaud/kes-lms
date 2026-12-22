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

  const statusColors: Record<string, string> = {
    PRESENT: 'bg-pine-600/10 text-pine-700 dark:bg-pine-400/15 dark:text-pine-300 border border-pine-600/25',
    ABSENT: 'bg-oxblood-500/10 text-oxblood-600 dark:bg-oxblood-400/15 dark:text-oxblood-300 border border-oxblood-500/25',
    RECOVERED: 'bg-harbour-500/10 text-harbour-600 dark:bg-harbour-400/15 dark:text-harbour-300 border border-harbour-500/25',
    EXCUSED: 'bg-brass-500/15 text-brass-600 dark:bg-brass-400/15 dark:text-brass-300 border border-brass-500/25',
    LATE: 'bg-brass-500/15 text-brass-600 dark:bg-brass-400/15 dark:text-brass-300 border border-brass-500/25',
  };

  if (loading) {
    return <div className="flex items-center justify-center py-12"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  }

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-medium tracking-tight">My Attendance</h1>

      {analytics && (
        <div className="grid gap-4 md:grid-cols-4">
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Attendance Rate</CardTitle></CardHeader>
            <CardContent><div className="font-display text-3xl font-medium tabular-nums">{analytics.presentPercentage}%</div></CardContent></Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Present</CardTitle></CardHeader>
            <CardContent><div className="font-display text-2xl font-medium tabular-nums text-pine-700 dark:text-pine-300">{analytics.present}</div></CardContent></Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Absent</CardTitle></CardHeader>
            <CardContent><div className="font-display text-2xl font-medium tabular-nums text-oxblood-600 dark:text-oxblood-300">{analytics.absent}</div></CardContent></Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Recovered</CardTitle></CardHeader>
            <CardContent><div className="font-display text-2xl font-medium tabular-nums text-harbour-600 dark:text-harbour-300">{analytics.recovered}</div></CardContent></Card>
        </div>
      )}

      {opportunities.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Recovery Opportunities</CardTitle></CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">You missed these classes. Watch the recording to recover attendance.</p>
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
                    <TableCell className="font-medium">{o.lecture?.title || '-'}</TableCell>
                    <TableCell className="text-xs">{o.lecture?.scheduledAt ? new Date(o.lecture.scheduledAt).toLocaleDateString() : '-'}</TableCell>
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
          <CardHeader><CardTitle>Recent Attendance</CardTitle></CardHeader>
          <CardContent className="p-0">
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
                    <TableCell className="text-sm">{r.lecture?.title || '-'}</TableCell>
                    <TableCell>{r.lecture?.subject?.name}</TableCell>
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
      )}
    </div>
  );
}
