import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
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
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">My Downloads</h1>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Files</CardTitle>
            <File className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{downloads.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Storage Used</CardTitle>
            <HardDrive className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{formatSize(totalStorage)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Offline Access</CardTitle>
            <Download className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <Badge className={downloads.length > 0 ? 'bg-pine-600/10 text-pine-700 dark:bg-pine-400/15 dark:text-pine-300 border border-pine-600/25 dark:border-pine-400/30' : 'bg-secondary text-muted-foreground border border-border'}>
              {downloads.length > 0 ? `${downloads.length} files available` : 'No files cached'}
            </Badge>
          </CardContent>
        </Card>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search downloads..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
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
                <TableRow><TableCell colSpan={6} className="text-center py-12"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
                  {search ? 'No downloads match your search' : 'No downloads yet. Download resources or recordings to see them here.'}
                </TableCell></TableRow>
              ) : filtered.map(d => (
                <TableRow key={d.id}>
                  <TableCell className="font-medium max-w-[200px] truncate">{d.fileName}</TableCell>
                  <TableCell className="text-xs max-w-[150px] truncate">{d.resource?.title || d.recording?.lecture?.title || '-'}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{d.fileType}</Badge>
                  </TableCell>
                  <TableCell className="text-sm">{formatSize(d.fileSize)}</TableCell>
                  <TableCell className="text-xs">{formatDate(d.downloadedAt)}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="sm" onClick={() => handleDelete(d.id)} disabled={deleting === d.id}>
                      {deleting === d.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3 w-3 text-oxblood-600 dark:text-oxblood-300" />}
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
