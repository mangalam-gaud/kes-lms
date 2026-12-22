import { useState, useEffect, useCallback } from 'react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Badge } from '../../components/ui/badge';
import { Card, CardContent } from '../../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '../../components/ui/table';
import { Plus, Loader2, Download, Trash2, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { formatDate } from '../../lib/utils';

const API_BASE = '/api/v1/reports';

function getCsrfToken() {
  const match = document.cookie.match(/(?:^|;\s*)csrf-token=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : undefined;
}

async function fetchApi(path: string, options?: RequestInit) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = getCsrfToken();
  if (token) headers['X-CSRF-Token'] = token;
  const res = await fetch(`${API_BASE}${path}`, { credentials: 'include', headers, ...options });
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || 'Request failed');
  return json;
}

interface Report {
  id: string; name: string; type: string; format: string; status: string;
  filePath: string | null; createdAt: string; user: { username: string } | null;
}

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-brass-500/15 text-brass-600 dark:bg-brass-400/15 dark:text-brass-300 border border-brass-500/25 dark:border-brass-400/30',
  PROCESSING: 'bg-harbour-500/10 text-harbour-600 dark:bg-harbour-400/15 dark:text-harbour-300 border border-harbour-500/25 dark:border-harbour-400/30',
  COMPLETED: 'bg-pine-600/10 text-pine-700 dark:bg-pine-400/15 dark:text-pine-300 border border-pine-600/25 dark:border-pine-400/30',
  FAILED: 'bg-oxblood-500/10 text-oxblood-600 dark:bg-oxblood-400/15 dark:text-oxblood-300 border border-oxblood-500/25 dark:border-oxblood-400/30',
};

const REPORT_TYPES = [
  'ATTENDANCE', 'ASSIGNMENT', 'EXAMINATION', 'ACADEMIC',
];

export default function ReportsPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [showGenerate, setShowGenerate] = useState(false);
  const [genForm, setGenForm] = useState({ name: '', type: 'ATTENDANCE', format: 'CSV' });
  const [saving, setSaving] = useState(false);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (search) params.set('search', search);
      if (typeFilter !== 'ALL') params.set('type', typeFilter);
      const json = await fetchApi(`?${params}`);
      setReports(json.data || []);
      if (json.meta) setMeta(json.meta);
    } catch { toast.error('Failed to load reports'); } finally { setLoading(false); }
  }, [page, search, typeFilter]);

  useEffect(() => { fetchReports(); }, [fetchReports]);

  const handleGenerate = async () => {
    setSaving(true);
    try {
      await fetchApi('', { method: 'POST', body: JSON.stringify(genForm) });
      toast.success('Report generated');
      setShowGenerate(false);
      setGenForm({ name: '', type: 'ATTENDANCE', format: 'CSV' });
      fetchReports();
    } catch (e: any) { toast.error(e.message); } finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this report?')) return;
    try { await fetchApi(`/${id}`, { method: 'DELETE' }); toast.success('Report deleted'); fetchReports(); } catch (e: any) { toast.error(e.message); }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Reports</h1>

      <div className="flex flex-wrap items-center gap-4">
        <Search className="h-4 w-4 text-muted-foreground -mr-3" />
        <Input placeholder="Search reports..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} className="max-w-xs" />
        <Select value={typeFilter} onValueChange={v => { setTypeFilter(v); setPage(1); }}>
          <SelectTrigger className="max-w-[160px]"><SelectValue placeholder="Type" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Types</SelectItem>
            {REPORT_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
          </SelectContent>
        </Select>
        <Button onClick={() => setShowGenerate(true)}><Plus className="h-4 w-4 mr-2" />Generate Report</Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Format</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></TableCell></TableRow>
              ) : reports.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No reports yet</TableCell></TableRow>
              ) : reports.map(r => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.name}</TableCell>
                  <TableCell><Badge variant="outline">{r.type}</Badge></TableCell>
                  <TableCell className="text-xs">{r.format}</TableCell>
                  <TableCell><Badge className={STATUS_COLORS[r.status] || ''}>{r.status}</Badge></TableCell>
                  <TableCell className="text-xs">{formatDate(r.createdAt)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      {r.status === 'COMPLETED' && (
                        <Button variant="outline" size="sm" title="Download"><Download className="h-3 w-3" /></Button>
                      )}
                      <Button variant="outline" size="sm" onClick={() => handleDelete(r.id)} title="Delete"><Trash2 className="h-3 w-3 text-oxblood-600 dark:text-oxblood-300" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {meta.totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
          <span className="py-2 text-sm">Page {page} of {meta.totalPages}</span>
          <Button variant="outline" size="sm" disabled={page >= meta.totalPages} onClick={() => setPage(p => p + 1)}>Next</Button>
        </div>
      )}

      <Dialog open={showGenerate} onOpenChange={setShowGenerate}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Generate Report</DialogTitle><DialogDescription>Configure report parameters.</DialogDescription></DialogHeader>
          <div className="grid gap-4 py-4">
            <div><Label>Report Name *</Label><Input value={genForm.name} onChange={e => setGenForm(f => ({ ...f, name: e.target.value }))} placeholder="Attendance Report" /></div>
            <div><Label>Type *</Label>
              <Select value={genForm.type} onValueChange={v => setGenForm(f => ({ ...f, type: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {REPORT_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div><Label>Format *</Label>
              <Select value={genForm.format} onValueChange={v => setGenForm(f => ({ ...f, format: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="CSV">CSV</SelectItem>
                  <SelectItem value="EXCEL">Excel</SelectItem>
                  <SelectItem value="PDF">PDF</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowGenerate(false)}>Cancel</Button>
            <Button onClick={handleGenerate} disabled={saving || !genForm.name}>{saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}Generate</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
