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
    <div className="space-y-6 animate-fade-up">
      <div className="space-y-1.5 border-b border-foreground/15 pb-5">
        <p className="editorial-kicker flex items-center gap-2 text-brass">
          <span className="inline-block h-px w-5 bg-brass" aria-hidden="true" />
          <span>Lecture archive</span>
        </p>
        <h1 className="font-display text-[30px] font-medium leading-[1.08] tracking-[-0.025em] text-foreground sm:text-[34px]">
          Recorded Lectures
        </h1>
        <p className="text-[13.5px] text-muted-foreground">
          Review archived sessions and recover missed attendance by watching through to completion.
        </p>
      </div>

      <Card>
        <CardContent className="p-0 sm:p-0">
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
                <TableRow><TableCell colSpan={6} className="py-12 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin text-brass" /></TableCell></TableRow>
              ) : recordings.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="py-12 text-center font-mono text-[12px] text-muted-foreground">No recordings available in the archive yet.</TableCell></TableRow>
              ) : recordings.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium text-foreground">{r.lecture?.title || r.fileName}</TableCell>
                  <TableCell className="text-muted-foreground">{r.lecture?.subject?.name}</TableCell>
                  <TableCell className="font-mono text-[11.5px] text-muted-foreground">{r.lecture?.batch?.name}</TableCell>
                  <TableCell className="font-mono text-[12px] tabular-nums">{fmtDuration(r.duration)}</TableCell>
                  <TableCell className="font-mono text-[12px] text-muted-foreground tabular-nums">{new Date(r.createdAt).toLocaleDateString()}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1.5">
                      <Button size="sm" variant="outline" onClick={() => getPlayUrl(r)}>
                        <Play className="h-3.5 w-3.5" />
                        <span>Watch</span>
                      </Button>
                      <Button size="sm" variant="ghost" aria-label={`Download ${r.lecture?.title || r.fileName}`} onClick={() => handleDownload(r.id)}>
                        <Download className="h-3.5 w-3.5 text-muted-foreground" />
                      </Button>
                    </div>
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
            <p className="py-8 text-center font-mono text-[12px] text-muted-foreground">Loading playback stream…</p>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
