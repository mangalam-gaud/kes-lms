import { useState, useEffect } from 'react';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Input } from '../../components/ui/input';
import { Card, CardContent } from '../../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { Loader2, Play, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

interface Recording {
  id: string; lectureId: string; fileName: string; filePath: string; thumbnailPath: string | null;
  duration: number | null; resolution: string; storageSize: number | null; status: string;
  watermarkEnabled: boolean; watchCount: number; completionCount: number; createdAt: string;
  processingStartedAt: string | null; processingCompletedAt: string | null;
  lecture?: { id: string; title: string; subject: { name: string }; teacher: { id: string; firstName: string; lastName: string }; batch: { name: string } };
  _count?: { progress: number; watchEvents: number; downloads: number };
}

export default function RecordingsPage() {
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [playUrl, setPlayUrl] = useState<string | null>(null);
  const [playDialogOpen, setPlayDialogOpen] = useState(false);

  const limit = 20;

  function fetchRecordings() {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (search) params.set('search', search);
    if (statusFilter) params.set('status', statusFilter);
    fetch(`${API_BASE}/recordings?${params}`, { credentials: 'include' })
      .then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.message); setRecordings(j.data || []); setTotal(j.meta?.total || 0); })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => { fetchRecordings(); }, [page, search, statusFilter]);

  async function getPlayUrl(id: string) {
    try {
      const res = await fetch(`${API_BASE}/recordings/${id}/play`, { credentials: 'include' });
      const j = await res.json();
      if (!res.ok) throw new Error(j.message);
      setPlayUrl(j.data?.url || null);
      setPlayDialogOpen(true);
    } catch (err: any) { toast.error(err.message); }
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this recording?')) return;
    try {
      const res = await fetch(`${API_BASE}/recordings/${id}`, { method: 'DELETE', credentials: 'include' });
      if (!res.ok) { const j = await res.json(); throw new Error(j.message); }
      toast.success('Recording deleted');
      fetchRecordings();
    } catch (err: any) { toast.error(err.message); }
  }

  function formatSize(bytes: number | null): string {
    if (!bytes) return '-';
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function formatDuration(seconds: number | null): string {
    if (!seconds) return '-';
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    if (m < 60) return `${m}m ${s}s`;
    return `${Math.floor(m / 60)}h ${m % 60}m ${s}s`;
  }

  function formatDate(d: string | null): string {
    if (!d) return '-';
    return new Date(d).toLocaleDateString();
  }

  const statusColors: Record<string, string> = {
    PROCESSING: 'bg-brass-500/15 text-brass-600 dark:bg-brass-400/15 dark:text-brass-300 border border-brass-500/25',
    AVAILABLE: 'bg-pine-600/10 text-pine-700 dark:bg-pine-400/15 dark:text-pine-300 border border-pine-600/25',
    FAILED: 'bg-oxblood-500/10 text-oxblood-600 dark:bg-oxblood-400/15 dark:text-oxblood-300 border border-oxblood-500/25',
    DELETED: 'bg-secondary text-muted-foreground border border-border',
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-foreground/15 pb-5 space-y-1.5">
        <p className="editorial-kicker text-brass flex items-center gap-2">
          <span className="inline-block h-px w-5 bg-brass" aria-hidden="true" />
          <span>Media library · Archive</span>
        </p>
        <h1 className="font-display text-[30px] font-medium leading-[1.1] tracking-[-0.025em] text-foreground sm:text-[34px]">
          Recordings
        </h1>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Input placeholder="Search recordings..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="w-full sm:max-w-sm" />
        <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v === 'all' ? '' : v); setPage(1); }}>
          <SelectTrigger className="w-full sm:w-40"><SelectValue placeholder="All statuses" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="PROCESSING">Processing</SelectItem>
            <SelectItem value="AVAILABLE">Available</SelectItem>
            <SelectItem value="FAILED">Failed</SelectItem>
          </SelectContent>
        </Select>
      </div>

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
                <TableHead>Watched</TableHead>
                <TableHead>Completed</TableHead>
                <TableHead>Uploaded</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={9} className="text-center py-12"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></TableCell></TableRow>
              ) : recordings.length === 0 ? (
                <TableRow><TableCell colSpan={9} className="text-center py-12 text-muted-foreground">No recordings found</TableCell></TableRow>
              ) : recordings.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.lecture?.title || r.fileName}</TableCell>
                  <TableCell>
                    <span className="text-xs text-muted-foreground">{r.lecture?.subject.name} / {r.lecture?.batch.name}</span>
                  </TableCell>
                  <TableCell><Badge className={statusColors[r.status] || 'bg-secondary text-muted-foreground border border-border'}>{r.status}</Badge></TableCell>
                  <TableCell>{formatDuration(r.duration)}</TableCell>
                  <TableCell>{formatSize(r.storageSize)}</TableCell>
                  <TableCell>{r.watchCount}</TableCell>
                  <TableCell>{r.completionCount}</TableCell>
                  <TableCell className="text-xs">{formatDate(r.createdAt)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      {r.status === 'AVAILABLE' && (
                        <>
                          <Button size="icon" variant="ghost" onClick={() => getPlayUrl(r.id)} title="Play">
                            <Play className="h-4 w-4" />
                          </Button>
                        </>
                      )}
                      <Button size="icon" variant="ghost" onClick={() => handleDelete(r.id)} title="Delete">
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {total > limit && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground">{total} total recordings</p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
            <Button variant="outline" size="sm" disabled={page * limit >= total} onClick={() => setPage(page + 1)}>Next</Button>
          </div>
        </div>
      )}

      <Dialog open={playDialogOpen} onOpenChange={setPlayDialogOpen}>
        <DialogContent className="sm:max-w-4xl">
          <DialogHeader><DialogTitle>Play Recording</DialogTitle></DialogHeader>
          {playUrl ? (
            <video controls className="w-full rounded-sm border border-border" autoPlay>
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
