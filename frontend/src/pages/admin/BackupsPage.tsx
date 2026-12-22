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
      <div className="flex flex-col gap-4 border-b border-foreground/15 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="editorial-kicker text-brass flex items-center gap-2">
            <span className="inline-block h-px w-5 bg-brass" aria-hidden="true" />
            <span>System archives · Recovery</span>
          </p>
          <h1 className="font-display text-[30px] font-medium leading-[1.1] tracking-[-0.025em] text-foreground sm:text-[34px]">
            Snapshots
          </h1>
          <p className="text-[13.5px] text-muted-foreground">
            High-level summary of saved portal snapshots.
          </p>
        </div>
        <Button onClick={createBackup} disabled={creating} className="w-fit">
          {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          <span>Create Snapshot</span>
        </Button>
      </div>

      <div className="grid divide-y divide-border border-b border-foreground/15 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div className="flex flex-col gap-3 px-5 py-4 first:pl-0">
          <div className="flex items-center justify-between">
            <span className="editorial-kicker text-muted-foreground">Total snapshots</span>
            <HardDrive className="h-3.5 w-3.5 text-brass/80" />
          </div>
          <span className="font-display text-[32px] font-medium leading-none tabular-nums text-foreground">{backups.length}</span>
        </div>
        <div className="flex flex-col gap-3 px-5 py-4">
          <div className="flex items-center justify-between">
            <span className="editorial-kicker text-muted-foreground">Latest snapshot</span>
            <Calendar className="h-3.5 w-3.5 text-brass/80" />
          </div>
          <span className="font-display text-[22px] font-medium leading-tight tabular-nums text-foreground">
            {backups[0] ? formatDate(backups[0].createdAt) : 'None yet'}
          </span>
        </div>
        <div className="flex flex-col gap-3 px-5 py-4">
          <div className="flex items-center justify-between">
            <span className="editorial-kicker text-muted-foreground">Total storage</span>
            <HardDrive className="h-3.5 w-3.5 text-brass/80" />
          </div>
          <span className="font-display text-[32px] font-medium leading-none tabular-nums text-foreground">
            {formatSize(backups.reduce((a, b) => a + (b.size || 0), 0))}
          </span>
        </div>
      </div>

      <Card className="overflow-hidden">
        <CardHeader className="border-b border-border py-4">
          <CardTitle>Snapshot History</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="font-mono text-[11px] uppercase tracking-[0.08em]">Snapshot</TableHead>
                <TableHead className="font-mono text-[11px] uppercase tracking-[0.08em]">Type</TableHead>
                <TableHead className="font-mono text-[11px] uppercase tracking-[0.08em]">Size</TableHead>
                <TableHead className="font-mono text-[11px] uppercase tracking-[0.08em]">Created</TableHead>
                <TableHead className="text-right font-mono text-[11px] uppercase tracking-[0.08em]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={5} className="py-10 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin text-muted-foreground" /></TableCell></TableRow>
              ) : backups.length === 0 ? (
                <TableRow><TableCell colSpan={5} className="py-10 text-center font-mono text-[12px] text-muted-foreground">No snapshots created yet. Click Create Snapshot to save one.</TableCell></TableRow>
              ) : backups.map((b, idx) => (
                <TableRow key={b.id}>
                  <TableCell className="text-[13.5px] font-medium">{b.type === 'manual' ? 'Manual Snapshot' : 'Scheduled Snapshot'} #{backups.length - idx}</TableCell>
                  <TableCell><span className="font-mono text-[11px] uppercase tracking-[0.06em] text-muted-foreground">{b.type}</span></TableCell>
                  <TableCell className="font-mono text-[12.5px] tabular-nums">{formatSize(b.size)}</TableCell>
                  <TableCell className="font-mono text-[11.5px] text-muted-foreground tabular-nums">{formatDate(b.createdAt)}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="sm" onClick={() => restoreBackup(b.id)}>
                      <RotateCcw className="h-3 w-3" /> Restore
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
