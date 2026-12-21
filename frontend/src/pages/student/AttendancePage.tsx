import { useState, useEffect } from 'react';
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
    PRESENT: 'bg-green-500', ABSENT: 'bg-red-500', RECOVERED: 'bg-blue-500', EXCUSED: 'bg-yellow-500', LATE: 'bg-orange-500',
  };

  if (loading) {
    return <div className="flex items-center justify-center py-12"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">My Attendance</h1>

      {analytics && (
        <div className="grid gap-4 md:grid-cols-4">
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Attendance Rate</CardTitle></CardHeader>
            <CardContent><div className="text-3xl font-bold">{analytics.presentPercentage}%</div></CardContent></Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Present</CardTitle></CardHeader>
            <CardContent><div className="text-2xl font-bold text-mint-400">{analytics.present}</div></CardContent></Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Absent</CardTitle></CardHeader>
            <CardContent><div className="text-2xl font-bold text-[#fd8bad]">{analytics.absent}</div></CardContent></Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Recovered</CardTitle></CardHeader>
            <CardContent><div className="text-2xl font-bold text-blue-600">{analytics.recovered}</div></CardContent></Card>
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
                      <Button size="sm" variant="outline" onClick={() => window.open(`/student/recordings`, '_self')}>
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
                    <TableCell><Badge className={`${statusColors[r.status] || 'bg-gray-500'} text-white`}>{r.status}</Badge></TableCell>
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
