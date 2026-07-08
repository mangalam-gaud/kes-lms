import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { Loader2, RotateCcw, Plus, HardDrive, Calendar } from 'lucide-react';
import toast from 'react-hot-toast';
import { formatDate } from '../../lib/utils';

const API = '/api/v1/system';

function getCsrfToken() {
  const match = document.cookie.match(/(?:^|;\s*)csrf-token=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : undefined;
}

export default function BackupsPage() {
  const [backups, setBackups] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const fetchBackups = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API}/backups`, { credentials: 'include' });
      if (res.ok) { const json = await res.json(); setBackups(json.data || []); }
      else { const json = await res.json(); toast.error(json.error || 'Failed to load backups'); }
    } catch { toast.error('Failed to load backups'); } finally { setLoading(false); }
  };

  useEffect(() => { fetchBackups(); }, []);

  const createBackup = async () => {
    setCreating(true);
    try {
      const csrf = getCsrfToken();
      const res = await fetch(`${API}/backups`, {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json', ...(csrf ? { 'X-CSRF-Token': csrf } : {}) },
        body: JSON.stringify({ type: 'manual' }),
      });
      const json = await res.json();
      if (res.ok) { toast.success('Backup created'); fetchBackups(); }
      else throw new Error(json.error || 'Failed');
    } catch (e: any) { toast.error(e.message); } finally { setCreating(false); }
  };

  const restoreBackup = async (backupId: string) => {
    if (!confirm('Restore from this backup? This will overwrite current data.')) return;
    try {
      const csrf = getCsrfToken();
      const res = await fetch(`${API}/backups/${backupId}/restore`, {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json', ...(csrf ? { 'X-CSRF-Token': csrf } : {}) },
      });
      const json = await res.json();
      if (res.ok) toast.success('Restore initiated');
      else throw new Error(json.error || 'Failed');
    } catch (e: any) { toast.error(e.message); }
  };

  function formatSize(bytes: number) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Backup Management</h1>
        <Button onClick={createBackup} disabled={creating}>
          {creating ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
          Create Backup
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Total Backups</CardTitle></CardHeader>
          <CardContent><div className="flex items-center gap-2"><HardDrive className="h-4 w-4" /><span className="text-2xl font-bold">{backups.length}</span></div></CardContent>
        </Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Latest Backup</CardTitle></CardHeader>
          <CardContent><div className="flex items-center gap-2"><Calendar className="h-4 w-4" /><span className="text-sm">{backups[0] ? formatDate(backups[0].createdAt) : 'N/A'}</span></div></CardContent>
        </Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Total Size</CardTitle></CardHeader>
          <CardContent><span className="text-2xl font-bold">{formatSize(backups.reduce((a, b) => a + (b.size || 0), 0))}</span></CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Backup History</CardTitle></CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>File Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Size</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={5} className="text-center py-8"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></TableCell></TableRow>
              ) : backups.length === 0 ? (
                <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No backups found</TableCell></TableRow>
              ) : backups.map((b) => (
                <TableRow key={b.id}>
                  <TableCell className="font-mono text-xs max-w-[300px] truncate">{b.filename}</TableCell>
                  <TableCell><Badge variant="outline">{b.type}</Badge></TableCell>
                  <TableCell>{formatSize(b.size)}</TableCell>
                  <TableCell className="text-xs">{formatDate(b.createdAt)}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="sm" onClick={() => restoreBackup(b.id)}>
                      <RotateCcw className="h-3 w-3 mr-1" /> Restore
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
