import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { Loader2, RotateCcw, Plus, HardDrive, Calendar } from 'lucide-react';
import toast from 'react-hot-toast';
import { formatDate } from '../../lib/utils';

const API = '/api/v1/system';

function getCsrfToken() {
  const match = document.cookie.match(/(?:^|;\s*)csrf-token=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : undefined;
}

interface BackupRecord {
  id: string;
  type: string;
  size: number;
  createdAt: string;
}

export default function BackupsPage() {
  const [backups, setBackups] = useState<BackupRecord[]>([]);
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
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed');
    } finally { setCreating(false); }
  };

  const restoreBackup = async (backupId: string) => {
    if (!confirm('Restore from this snapshot? This will overwrite current data.')) return;
    try {
      const csrf = getCsrfToken();
      const res = await fetch(`${API}/backups/${backupId}/restore`, {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json', ...(csrf ? { 'X-CSRF-Token': csrf } : {}) },
      });
      const json = await res.json();
      if (res.ok) toast.success('Restore initiated');
      else throw new Error(json.error || 'Failed');
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed');
    }
  };

  function formatSize(bytes: number) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-medium tracking-tight text-foreground">
            Snapshots
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            High-level summary of saved portal snapshots.
          </p>
        </div>
        <Button onClick={createBackup} disabled={creating}>
          {creating ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
          Create Snapshot
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-normal text-muted-foreground">Total Snapshots</CardTitle></CardHeader>
          <CardContent><div className="flex items-center gap-2"><HardDrive className="h-4 w-4 text-muted-foreground" /><span className="text-2xl font-medium tabular-nums">{backups.length}</span></div></CardContent>
        </Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-normal text-muted-foreground">Latest Snapshot</CardTitle></CardHeader>
          <CardContent><div className="flex items-center gap-2"><Calendar className="h-4 w-4 text-muted-foreground" /><span className="text-sm tabular-nums">{backups[0] ? formatDate(backups[0].createdAt) : 'None yet'}</span></div></CardContent>
        </Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-normal text-muted-foreground">Total Storage</CardTitle></CardHeader>
          <CardContent><span className="text-2xl font-medium tabular-nums">{formatSize(backups.reduce((a, b) => a + (b.size || 0), 0))}</span></CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base font-medium">Snapshot History</CardTitle></CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Snapshot</TableHead>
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
                <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No snapshots created yet. Click Create Snapshot to save one.</TableCell></TableRow>
              ) : backups.map((b, idx) => (
                <TableRow key={b.id}>
                  <TableCell className="text-sm font-medium">{b.type === 'manual' ? 'Manual Snapshot' : 'Scheduled Snapshot'} #{backups.length - idx}</TableCell>
                  <TableCell><span className="text-xs text-muted-foreground capitalize">{b.type}</span></TableCell>
                  <TableCell className="tabular-nums text-sm">{formatSize(b.size)}</TableCell>
                  <TableCell className="text-xs text-muted-foreground tabular-nums">{formatDate(b.createdAt)}</TableCell>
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
