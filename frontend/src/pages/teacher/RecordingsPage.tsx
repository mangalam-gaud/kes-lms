import { useState, useEffect } from 'react';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Card, CardContent } from '../../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { Loader2, Play } from 'lucide-react';
import toast from 'react-hot-toast';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

interface Recording {
  id: string; lectureId: string; fileName: string; filePath: string; thumbnailPath: string | null;
  duration: number | null; resolution: string; storageSize: number | null; status: string;
  watchCount: number; completionCount: number; createdAt: string;
  lecture?: { id: string; title: string; subject: { name: string }; batch: { name: string } };
}

export default function TeacherRecordingsPage() {
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [loading, setLoading] = useState(true);
  const [playUrl, setPlayUrl] = useState<string | null>(null);
  const [playDialogOpen, setPlayDialogOpen] = useState(false);
  const limit = 50;

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ limit: String(limit) });
    fetch(`${API_BASE}/recordings?${params}`, { credentials: 'include' })
      .then(async (r) => { const j = await r.json(); if (r.ok) setRecordings(j.data || []); })
      .catch(() => {}).finally(() => setLoading(false));
  }, []);

  async function getPlayUrl(id: string) {
    try {
      const res = await fetch(`${API_BASE}/recordings/${id}/play`, { credentials: 'include' });
      const j = await res.json();
      if (!res.ok) throw new Error(j.message);
      setPlayUrl(j.data?.url || null);
      setPlayDialogOpen(true);
    } catch (err: any) { toast.error(err.message); }
  }

  const sc: Record<string, string> = { PROCESSING: 'bg-yellow-500', AVAILABLE: 'bg-green-500', FAILED: 'bg-red-500', DELETED: 'bg-gray-500' };

  function fmtDuration(s: number | null) { if (!s) return '-'; const m = Math.floor(s / 60); return `${m}m ${s % 60}s`; }
  function fmtSize(b: number | null) { if (!b) return '-'; return b < 1048576 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1048576).toFixed(1)} MB`; }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">My Recordings</h1>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Lecture</TableHead>
                <TableHead>Subject / Batch</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Size</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={6} className="text-center py-12"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></TableCell></TableRow>
              ) : recordings.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="text-center py-12 text-muted-foreground">No recordings</TableCell></TableRow>
              ) : recordings.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.lecture?.title || r.fileName}</TableCell>
                  <TableCell><span className="text-xs text-muted-foreground">{r.lecture?.subject?.name} / {r.lecture?.batch?.name}</span></TableCell>
                  <TableCell><Badge className={`${sc[r.status] || 'bg-gray-500'} text-white`}>{r.status}</Badge></TableCell>
                  <TableCell>{fmtDuration(r.duration)}</TableCell>
                  <TableCell>{fmtSize(r.storageSize)}</TableCell>
                  <TableCell className="text-right">
                    {r.status === 'AVAILABLE' && (
                      <Button size="icon" variant="ghost" onClick={() => getPlayUrl(r.id)}><Play className="h-4 w-4" /></Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={playDialogOpen} onOpenChange={setPlayDialogOpen}>
        <DialogContent className="sm:max-w-4xl">
          <DialogHeader><DialogTitle>Play Recording</DialogTitle></DialogHeader>
          {playUrl ? (
            <video controls className="w-full rounded-lg" autoPlay>
              <source src={playUrl} type="video/mp4" />
            </video>
          ) : (
            <p className="text-center text-muted-foreground py-8">No URL available</p>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
