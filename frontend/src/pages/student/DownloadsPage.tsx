import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { Search, Loader2, Trash2, Download, HardDrive, File } from 'lucide-react';
import toast from 'react-hot-toast';
import { formatDate } from '../../lib/utils';

const API_BASE = '/api/v1';

function getCsrfToken() {
  const match = document.cookie.match(/(?:^|;\s*)csrf-token=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : undefined;
}

interface DownloadItem {
  id: string; fileName: string; filePath: string; fileSize: number; fileType: string; downloadedAt: string;
  resource?: { id: string; title: string; fileName: string; fileType: string };
  recording?: { id: string; fileName: string; lecture: { id: string; title: string } };
}

export default function DownloadsPage() {
  const [downloads, setDownloads] = useState<DownloadItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [deleting, setDeleting] = useState<string | null>(null);

  const fetchDownloads = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/downloads/my`, { credentials: 'include' });
      const json = await res.json();
      if (res.ok) setDownloads(json.data || []);
      else throw new Error(json.message || 'Failed');
    } catch (e: any) { toast.error(e.message); } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchDownloads(); }, [fetchDownloads]);

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this download? The file will be removed from offline storage.')) return;
    setDeleting(id);
    try {
      const csrf = getCsrfToken();
      const res = await fetch(`${API_BASE}/downloads/${id}`, {
        method: 'DELETE', credentials: 'include',
        headers: csrf ? { 'X-CSRF-Token': csrf } : {},
      });
      const json = await res.json();
      if (res.ok) { toast.success('Download deleted'); fetchDownloads(); }
      else throw new Error(json.message || 'Failed');
    } catch (e: any) { toast.error(e.message); } finally { setDeleting(null); }
  };

  const totalStorage = downloads.reduce((a, d) => a + d.fileSize, 0);

  function formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  const filtered = downloads.filter(d =>
    !search || d.fileName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="space-y-1.5 border-b border-foreground/15 pb-5">
        <p className="editorial-kicker flex items-center gap-2 text-brass">
          <span className="inline-block h-px w-5 bg-brass" aria-hidden="true" />
          <span>Offline shelf</span>
        </p>
        <h1 className="font-display text-[30px] font-medium leading-[1.08] tracking-[-0.025em] text-foreground sm:text-[34px]">
          My Downloads
        </h1>
        <p className="text-[13.5px] text-muted-foreground">
          Cached lecture notes and archived recordings stored for offline reading.
        </p>
      </div>

      <div className="grid divide-y divide-border border-b border-foreground/15 md:grid-cols-3 md:divide-x md:divide-y-0">
        <div className="px-5 py-4">
          <div className="flex items-center justify-between gap-2">
            <span className="editorial-kicker text-muted-foreground">Total files</span>
            <File className="h-3.5 w-3.5 text-brass/80" />
          </div>
          <p className="mt-2 font-display text-[32px] font-medium leading-none tabular-nums text-foreground">
            {downloads.length}
          </p>
        </div>
        <div className="px-5 py-4">
          <div className="flex items-center justify-between gap-2">
            <span className="editorial-kicker text-muted-foreground">Storage used</span>
            <HardDrive className="h-3.5 w-3.5 text-brass/80" />
          </div>
          <p className="mt-2 font-display text-[32px] font-medium leading-none tabular-nums text-primary">
            {formatSize(totalStorage)}
          </p>
        </div>
        <div className="px-5 py-4">
          <div className="flex items-center justify-between gap-2">
            <span className="editorial-kicker text-muted-foreground">Offline access</span>
            <Download className="h-3.5 w-3.5 text-brass/80" />
          </div>
          <div className="mt-3">
            <Badge variant={downloads.length > 0 ? 'success' : 'secondary'}>
              {downloads.length > 0 ? `${downloads.length} files available` : 'No files cached'}
            </Badge>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative w-full max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search downloads…" value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
      </div>

      <Card>
        <CardContent className="p-0 sm:p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>File Name</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Size</TableHead>
                <TableHead>Downloaded</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={6} className="py-12 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin text-brass" /></TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="py-12 text-center font-mono text-[12px] text-muted-foreground">
                  {search ? 'No downloads match your search.' : 'No downloads yet. Save resources or recordings to access them here.'}
                </TableCell></TableRow>
              ) : filtered.map(d => (
                <TableRow key={d.id}>
                  <TableCell className="max-w-[200px] truncate font-medium text-foreground">{d.fileName}</TableCell>
                  <TableCell className="max-w-[180px] truncate text-[12.5px] text-muted-foreground">{d.resource?.title || d.recording?.lecture?.title || '—'}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{d.fileType}</Badge>
                  </TableCell>
                  <TableCell className="font-mono text-[12px] tabular-nums">{formatSize(d.fileSize)}</TableCell>
                  <TableCell className="font-mono text-[12px] text-muted-foreground tabular-nums">{formatDate(d.downloadedAt)}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="sm" aria-label={`Delete ${d.fileName}`} onClick={() => handleDelete(d.id)} disabled={deleting === d.id}>
                      {deleting === d.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5 text-oxblood-600 dark:text-oxblood-300" />}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
