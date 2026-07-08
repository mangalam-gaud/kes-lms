import { useState, useEffect, useCallback } from 'react';
import { Button } from '../../components/ui/button';
import { Card, CardContent } from '../../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { Loader2, Play, Download } from 'lucide-react';
import { VideoPlayer } from '../../components/common/VideoPlayer';
import toast from 'react-hot-toast';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

interface Recording {
  id: string; lectureId: string; fileName: string; filePath: string; thumbnailPath: string | null;
  duration: number | null; resolution: string; storageSize: number | null; status: string;
  watchCount: number; completionCount: number; createdAt: string;
  lecture?: { id: string; title: string; subject: { name: string }; batch: { name: string } };
}

export default function StudentRecordingsPage() {
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRecording, setSelectedRecording] = useState<Recording | null>(null);
  const [playUrl, setPlayUrl] = useState<string | null>(null);
  const [playDialogOpen, setPlayDialogOpen] = useState(false);
  const limit = 50;

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ status: 'AVAILABLE', limit: String(limit) });
    fetch(`${API_BASE}/recordings?${params}`, { credentials: 'include' })
      .then(async (r) => { const j = await r.json(); if (r.ok) setRecordings(j.data || []); })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, []);

  async function getPlayUrl(recording: Recording) {
    try {
      const res = await fetch(`${API_BASE}/recordings/${recording.id}/play`, { credentials: 'include' });
      const j = await res.json();
      if (!res.ok) throw new Error(j.message);
      setSelectedRecording(recording);
      setPlayUrl(j.data?.url);
      setPlayDialogOpen(true);
    } catch (err: any) { toast.error(err.message); }
  }

  const handleProgress = useCallback((percentage: number, position: number) => {
    if (!selectedRecording) return;
    fetch(`${API_BASE}/recordings/${selectedRecording.id}/progress`, {
      method: 'PUT', credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ watchPercentage: percentage, lastPosition: position, completed: percentage >= 60 }),
    }).catch(() => {});
  }, [selectedRecording]);

  const handleComplete = useCallback(() => {
    if (!selectedRecording) return;
    fetch(`${API_BASE}/recordings/${selectedRecording.id}/progress`, {
      method: 'PUT', credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ watchPercentage: 100, completed: true }),
    }).catch(() => {});
  }, [selectedRecording]);

  const handleWatchEvent = useCallback((eventType: string, metadata?: any) => {
    if (!selectedRecording) return;
    fetch(`${API_BASE}/recordings/${selectedRecording.id}/watch-events`, {
      method: 'POST', credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventType, metadata }),
    }).catch(() => {});
  }, [selectedRecording]);

  async function handleDownload(id: string) {
    try {
      const res = await fetch(`${API_BASE}/recordings/${id}/play`, { credentials: 'include' });
      const j = await res.json();
      if (!res.ok) throw new Error(j.message);
      window.open(j.data?.url, '_blank');
    } catch (err: any) { toast.error(err.message); }
  }

  function fmtDuration(s: number | null) { if (!s) return '-'; const m = Math.floor(s / 60); return `${m}m ${s % 60}s`; }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Recorded Lectures</h1>
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Lecture</TableHead>
                <TableHead>Subject</TableHead>
                <TableHead>Batch</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Recorded</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={6} className="text-center py-12"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></TableCell></TableRow>
              ) : recordings.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="text-center py-12 text-muted-foreground">No recordings available</TableCell></TableRow>
              ) : recordings.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.lecture?.title || r.fileName}</TableCell>
                  <TableCell>{r.lecture?.subject?.name}</TableCell>
                  <TableCell className="text-xs">{r.lecture?.batch?.name}</TableCell>
                  <TableCell>{fmtDuration(r.duration)}</TableCell>
                  <TableCell className="text-xs">{new Date(r.createdAt).toLocaleDateString()}</TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" variant="outline" onClick={() => getPlayUrl(r)}>
                      <Play className="mr-1 h-4 w-4" /> Watch
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => handleDownload(r.id)}>
                      <Download className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={playDialogOpen} onOpenChange={setPlayDialogOpen}>
        <DialogContent className="sm:max-w-5xl">
          <DialogHeader><DialogTitle>{selectedRecording?.lecture?.title || 'Recording'}</DialogTitle></DialogHeader>
          {playUrl && selectedRecording ? (
            <VideoPlayer
              src={playUrl}
              watermark={{ name: 'Student', studentId: 'N/A' }}
              onProgress={handleProgress}
              onComplete={handleComplete}
              onWatchEvent={handleWatchEvent}
              className="aspect-video"
            />
          ) : (
            <p className="text-center text-muted-foreground py-8">Loading...</p>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
