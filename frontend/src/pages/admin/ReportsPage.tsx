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

type Tab = 'reports' | 'scheduled';

interface Report {
  id: string; name: string; type: string; format: string; status: string; filters: any;
  filePath: string | null; fileSize: number | null; createdAt: string;
  user: { username: string } | null;
}

interface ScheduledReport {
  id: string; name: string; type: string; format: string; frequency: string;
  filters: any; nextRunAt: string; lastRunAt: string | null; isActive: boolean; createdAt: string;
}

const REPORT_TYPES = [
  'ACADEMIC', 'ATTENDANCE', 'ASSIGNMENT', 'EXAMINATION',
  'COMMUNICATION', 'AI', 'SYSTEM',
];

const REPORT_FORMATS = ['CSV', 'EXCEL', 'PDF'];
const FREQUENCIES = ['DAILY', 'WEEKLY', 'MONTHLY'];

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-brass-500/15 text-brass-700 dark:bg-brass-400/15 dark:text-brass-300 border border-brass-500/30 dark:border-brass-400/30',
  PROCESSING: 'bg-primary-soft text-primary-soft-foreground border border-primary/25',
  COMPLETED: 'bg-pine-600/10 text-pine-700 dark:bg-pine-400/15 dark:text-pine-300 border border-pine-600/25 dark:border-pine-400/30',
  FAILED: 'bg-oxblood-500/10 text-oxblood-600 dark:bg-oxblood-400/15 dark:text-oxblood-300 border border-oxblood-500/25 dark:border-oxblood-400/30',
};

export default function ReportsPage() {
  const [tab, setTab] = useState<Tab>('reports');
  const [reports, setReports] = useState<Report[]>([]);
  const [scheduled, setScheduled] = useState<ScheduledReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showGenerate, setShowGenerate] = useState(false);
  const [showSchedule, setShowSchedule] = useState(false);
  const [genForm, setGenForm] = useState({ name: '', type: 'ATTENDANCE', format: 'CSV' });
  const [schedForm, setSchedForm] = useState({ name: '', type: 'ATTENDANCE', format: 'CSV', frequency: 'WEEKLY' });
  const [saving, setSaving] = useState(false);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (search) params.set('search', search);
      if (typeFilter !== 'ALL') params.set('type', typeFilter);
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      if (dateFrom) params.set('dateFrom', dateFrom);
      if (dateTo) params.set('dateTo', dateTo);
      const json = await fetchApi(`?${params}`);
      setReports(json.data || []);
      if (json.meta) setMeta(json.meta);
    } catch { toast.error('Failed to load reports'); } finally { setLoading(false); }
  }, [page, search, typeFilter, statusFilter, dateFrom, dateTo]);

  const fetchScheduled = useCallback(async () => {
    try {
      const json = await fetchApi('/schedule');
      setScheduled(json.data || []);
    } catch { toast.error('Failed to load scheduled reports'); }
  }, []);

  useEffect(() => {
    if (tab === 'reports') fetchReports();
    else fetchScheduled();
  }, [tab, fetchReports, fetchScheduled]);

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

  const handleCreateSchedule = async () => {
    setSaving(true);
    try {
      await fetchApi('/schedule', { method: 'POST', body: JSON.stringify(schedForm) });
      toast.success('Scheduled report created');
      setShowSchedule(false);
      setSchedForm({ name: '', type: 'ATTENDANCE', format: 'CSV', frequency: 'WEEKLY' });
      fetchScheduled();
    } catch (e: any) { toast.error(e.message); } finally { setSaving(false); }
  };

  const handleDeleteSchedule = async (id: string) => {
    if (!confirm('Delete this scheduled report?')) return;
    try { await fetchApi(`/schedule/${id}`, { method: 'DELETE' }); toast.success('Scheduled report deleted'); fetchScheduled(); } catch (e: any) { toast.error(e.message); }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-foreground/15 pb-5 space-y-1.5">
        <p className="editorial-kicker text-brass flex items-center gap-2">
          <span className="inline-block h-px w-5 bg-brass" aria-hidden="true" />
          <span>Institutional records · Exports</span>
        </p>
        <h1 className="font-display text-[30px] font-medium leading-[1.1] tracking-[-0.025em] text-foreground sm:text-[34px]">
          Reports &amp; analytics
        </h1>
      </div>

      <div className="flex gap-6 border-b border-border">
        <button
          className={`border-b-2 pb-2.5 font-mono text-[11.5px] uppercase tracking-[0.08em] transition-colors ${tab === 'reports' ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
          onClick={() => { setTab('reports'); setPage(1); }}
        >
          Reports
        </button>
        <button
          className={`border-b-2 pb-2.5 font-mono text-[11.5px] uppercase tracking-[0.08em] transition-colors ${tab === 'scheduled' ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
          onClick={() => { setTab('scheduled'); }}
        >
          Scheduled reports
        </button>
      </div>

      {tab === 'reports' && (
        <>
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search reports..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} className="pl-9" />
            </div>
            <Select value={typeFilter} onValueChange={v => { setTypeFilter(v); setPage(1); }}>
              <SelectTrigger className="max-w-[160px]"><SelectValue placeholder="Type" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Types</SelectItem>
                {REPORT_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={v => { setStatusFilter(v); setPage(1); }}>
              <SelectTrigger className="max-w-[160px]"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Status</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="PROCESSING">Processing</SelectItem>
                <SelectItem value="COMPLETED">Completed</SelectItem>
                <SelectItem value="FAILED">Failed</SelectItem>
              </SelectContent>
            </Select>
            <Input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="max-w-[180px]" />
            <Input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="max-w-[180px]" />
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
                    <TableHead>Created By</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow><TableCell colSpan={7} className="text-center py-8"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></TableCell></TableRow>
                  ) : reports.length === 0 ? (
                    <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No reports yet</TableCell></TableRow>
                  ) : reports.map(r => (
                    <TableRow key={r.id}>
                      <TableCell className="font-medium">{r.name}</TableCell>
                      <TableCell><Badge variant="outline">{r.type}</Badge></TableCell>
                      <TableCell className="text-xs">{r.format}</TableCell>
                      <TableCell><Badge className={STATUS_COLORS[r.status] || ''}>{r.status}</Badge></TableCell>
                      <TableCell className="text-sm">{r.user?.username || '-'}</TableCell>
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
                <div><Label>Report Name *</Label><Input value={genForm.name} onChange={e => setGenForm(f => ({ ...f, name: e.target.value }))} placeholder="Monthly Attendance Report" /></div>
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
                      {REPORT_FORMATS.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}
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
        </>
      )}

      {tab === 'scheduled' && (
        <>
          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground">Schedule recurring report generation.</p>
            <Button onClick={() => setShowSchedule(true)}><Plus className="h-4 w-4 mr-2" />Schedule Report</Button>
          </div>

          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Format</TableHead>
                    <TableHead>Frequency</TableHead>
                    <TableHead>Next Run</TableHead>
                    <TableHead>Last Run</TableHead>
                    <TableHead>Active</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {scheduled.length === 0 ? (
                    <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">No scheduled reports</TableCell></TableRow>
                  ) : scheduled.map(s => (
                    <TableRow key={s.id}>
                      <TableCell className="font-medium">{s.name}</TableCell>
                      <TableCell><Badge variant="outline">{s.type}</Badge></TableCell>
                      <TableCell className="text-xs">{s.format}</TableCell>
                      <TableCell><Badge>{s.frequency}</Badge></TableCell>
                      <TableCell className="text-xs">{formatDate(s.nextRunAt)}</TableCell>
                      <TableCell className="text-xs">{s.lastRunAt ? formatDate(s.lastRunAt) : '-'}</TableCell>
                      <TableCell><Badge className={s.isActive ? 'bg-pine-600/10 text-pine-700 dark:bg-pine-400/15 dark:text-pine-300 border border-pine-600/25 dark:border-pine-400/30' : 'bg-secondary text-muted-foreground border border-border'}>{s.isActive ? 'Active' : 'Inactive'}</Badge></TableCell>
                      <TableCell className="text-right">
                        <Button variant="outline" size="sm" onClick={() => handleDeleteSchedule(s.id)}><Trash2 className="h-3 w-3 text-oxblood-600 dark:text-oxblood-300" /></Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Dialog open={showSchedule} onOpenChange={setShowSchedule}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader><DialogTitle>Schedule Report</DialogTitle><DialogDescription>Set up recurring report generation.</DialogDescription></DialogHeader>
              <div className="grid gap-4 py-4">
                <div><Label>Report Name *</Label><Input value={schedForm.name} onChange={e => setSchedForm(f => ({ ...f, name: e.target.value }))} placeholder="Weekly Attendance" /></div>
                <div><Label>Type *</Label>
                  <Select value={schedForm.type} onValueChange={v => setSchedForm(f => ({ ...f, type: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {REPORT_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div><Label>Format *</Label>
                  <Select value={schedForm.format} onValueChange={v => setSchedForm(f => ({ ...f, format: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {REPORT_FORMATS.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div><Label>Frequency *</Label>
                  <Select value={schedForm.frequency} onValueChange={v => setSchedForm(f => ({ ...f, frequency: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {FREQUENCIES.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setShowSchedule(false)}>Cancel</Button>
                <Button onClick={handleCreateSchedule} disabled={saving || !schedForm.name}>{saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}Create</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </>
      )}
    </div>
  );
}
