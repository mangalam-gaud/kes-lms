import { useState, useEffect } from 'react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Textarea } from '../../components/ui/textarea';
import { Label } from '../../components/ui/label';
import { Badge } from '../../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '../../components/ui/table';
import { Plus, Eye, Pencil, Trash2, Loader2, Send, CalendarClock, Archive } from 'lucide-react';
import toast from 'react-hot-toast';
import { formatDate } from '../../lib/utils';

const API_BASE = '/api/v1/communication';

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

const NOTICE_STATUSES = ['DRAFT', 'PUBLISHED', 'SCHEDULED', 'EXPIRED', 'ARCHIVED'] as const;
const NOTICE_PRIORITIES = ['LOW', 'NORMAL', 'HIGH', 'URGENT'] as const;
const NOTICE_CATEGORIES = ['GENERAL', 'ACADEMIC', 'EXAMINATION', 'ASSIGNMENT', 'ATTENDANCE', 'EVENT', 'PLACEMENT', 'SYSTEM', 'EMERGENCY'] as const;
const TARGET_AUDIENCES = ['ALL_USERS', 'ALL_STUDENTS', 'ALL_TEACHERS', 'SPECIFIC_BATCHES', 'SPECIFIC_STUDENTS', 'SPECIFIC_TEACHERS'] as const;

const statusColors: Record<string, string> = {
  DRAFT: 'bg-brass-500/15 text-brass-700 dark:bg-brass-400/15 dark:text-brass-300 border border-brass-500/30 dark:border-brass-400/30',
  PUBLISHED: 'bg-pine-600/10 text-pine-700 dark:bg-pine-400/15 dark:text-pine-300 border border-pine-600/25 dark:border-pine-400/30',
  SCHEDULED: 'bg-primary-soft text-primary-soft-foreground border border-primary/25',
  EXPIRED: 'bg-secondary text-muted-foreground border border-border',
  ARCHIVED: 'bg-oxblood-500/10 text-oxblood-600 dark:bg-oxblood-400/15 dark:text-oxblood-300 border border-oxblood-500/25 dark:border-oxblood-400/30',
};

const priorityColors: Record<string, string> = {
  LOW: 'bg-secondary text-muted-foreground border border-border',
  NORMAL: 'bg-primary-soft text-primary-soft-foreground border border-primary/25',
  HIGH: 'bg-brass-500/15 text-brass-700 dark:bg-brass-400/15 dark:text-brass-300 border border-brass-500/30 dark:border-brass-400/30',
  URGENT: 'bg-oxblood-500/10 text-oxblood-600 dark:bg-oxblood-400/15 dark:text-oxblood-300 border border-oxblood-500/25 dark:border-oxblood-400/30',
};

const categoryColors: Record<string, string> = {
  GENERAL: 'bg-secondary text-muted-foreground border border-border',
  ACADEMIC: 'bg-primary-soft text-primary-soft-foreground border border-primary/25',
  EXAMINATION: 'bg-pine-600/10 text-pine-700 dark:bg-pine-400/15 dark:text-pine-300 border border-pine-600/25 dark:border-pine-400/30',
  ASSIGNMENT: 'bg-pine-600/10 text-pine-700 dark:bg-pine-400/15 dark:text-pine-300 border border-pine-600/25 dark:border-pine-400/30',
  ATTENDANCE: 'bg-pine-600/10 text-pine-700 dark:bg-pine-400/15 dark:text-pine-300 border border-pine-600/25 dark:border-pine-400/30',
  EVENT: 'bg-oxblood-500/10 text-oxblood-600 dark:bg-oxblood-400/15 dark:text-oxblood-300 border border-oxblood-500/25 dark:border-oxblood-400/30',
  PLACEMENT: 'bg-pine-600/10 text-pine-700 dark:bg-pine-400/15 dark:text-pine-300 border border-pine-600/25 dark:border-pine-400/30',
  SYSTEM: 'bg-secondary text-muted-foreground border border-border',
  EMERGENCY: 'bg-oxblood-500/10 text-oxblood-600 dark:bg-oxblood-400/15 dark:text-oxblood-300 border border-oxblood-500/25 dark:border-oxblood-400/30',
};

function buildQuery(params: Record<string, string | number | boolean | undefined>) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '' && v !== 'ALL') sp.set(k, String(v)); });
  return sp.toString();
}

function _h() {
  const t = getCsrfToken();
  return { 'Content-Type': 'application/json', ...(t ? { 'X-CSRF-Token': t } : {}) };
}

interface Notice {
  id: string;
  title: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  targetAudience: string;
  targetIds: string[];
  publishAt: string | null;
  expiresAt: string | null;
  createdBy: { id: string; firstName: string; lastName: string } | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

interface Meta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

const defaultForm = {
  title: '',
  description: '',
  category: 'GENERAL',
  priority: 'NORMAL',
  status: 'DRAFT',
  targetAudience: 'ALL_USERS',
  targetIds: '',
  publishAt: '',
  expiresAt: '',
};

export default function NoticesPage() {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [meta, setMeta] = useState<Meta>({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<Record<string, string>>({ ...defaultForm });
  const [saving, setSaving] = useState(false);
  const [viewNotice, setViewNotice] = useState<Notice | null>(null);
  const [showView, setShowView] = useState(false);

  const fetchNotices = async () => {
    setLoading(true);
    try {
      const q = buildQuery({ search, category: categoryFilter, priority: priorityFilter, status: statusFilter, page, limit, sortBy: 'createdAt', sortOrder: 'desc' });
      const res = await fetch(`${API_BASE}/notices?${q}`, { credentials: 'include', headers: _h() });
      const json = await res.json();
      if (json.success) { setNotices(json.data || []); if (json.meta) setMeta(json.meta); }
    } catch { toast.error('Failed to load notices'); } finally { setLoading(false); }
  };

  useEffect(() => { fetchNotices(); }, [search, categoryFilter, priorityFilter, statusFilter, page, limit]);

  const openCreate = () => {
    setEditId(null);
    setForm({ ...defaultForm });
    setShowForm(true);
  };

  const openEdit = (notice: Notice) => {
    setEditId(notice.id);
    setForm({
      title: notice.title,
      description: notice.description,
      category: notice.category || 'GENERAL',
      priority: notice.priority || 'NORMAL',
      status: notice.status,
      targetAudience: notice.targetAudience || 'ALL_USERS',
      targetIds: Array.isArray(notice.targetIds) ? notice.targetIds.join(',') : (notice.targetIds || ''),
      publishAt: notice.publishAt ? notice.publishAt.substring(0, 16) : '',
      expiresAt: notice.expiresAt ? notice.expiresAt.substring(0, 16) : '',
    });
    setShowForm(true);
  };

  const saveNotice = async () => {
    setSaving(true);
    try {
      const method = editId ? 'PUT' : 'POST';
      const url = editId ? `/notices/${editId}` : '/notices';
      const body: Record<string, any> = { ...form };
      if (body.targetIds) body.targetIds = body.targetIds.split(',').map((t: string) => t.trim()).filter(Boolean);
      else body.targetIds = [];
      if (body.publishAt) body.publishAt = new Date(body.publishAt).toISOString();
      else delete body.publishAt;
      if (body.expiresAt) body.expiresAt = new Date(body.expiresAt).toISOString();
      else delete body.expiresAt;
      await fetchApi(url, { method, body: JSON.stringify(body) });
      toast.success(editId ? 'Notice updated' : 'Notice created');
      setShowForm(false);
      fetchNotices();
    } catch (err: any) { toast.error(err.message || 'Save failed'); } finally { setSaving(false); }
  };

  const deleteNotice = async (id: string) => {
    if (!confirm('Delete this notice?')) return;
    try {
      await fetchApi(`/notices/${id}`, { method: 'DELETE' });
      toast.success('Notice deleted');
      fetchNotices();
    } catch (err: any) { toast.error(err.message || 'Delete failed'); }
  };

  const publishNotice = async (id: string) => {
    try {
      await fetchApi(`/notices/${id}/publish`, { method: 'POST' });
      toast.success('Notice published');
      fetchNotices();
    } catch (err: any) { toast.error(err.message || 'Publish failed'); }
  };

  const scheduleNotice = async (id: string) => {
    const publishAt = prompt('Enter schedule date/time (YYYY-MM-DDTHH:MM, 24h format):');
    if (!publishAt) return;
    try {
      await fetchApi(`/notices/${id}/schedule`, { method: 'POST', body: JSON.stringify({ publishAt: new Date(publishAt).toISOString() }) });
      toast.success('Notice scheduled');
      fetchNotices();
    } catch (err: any) { toast.error(err.message || 'Schedule failed'); }
  };

  const archiveNotice = async (id: string) => {
    try {
      await fetchApi(`/notices/${id}/archive`, { method: 'POST' });
      toast.success('Notice archived');
      fetchNotices();
    } catch (err: any) { toast.error(err.message || 'Archive failed'); }
  };

  const openView = async (notice: Notice) => {
    try {
      const json = await fetchApi(`/notices/${notice.id}`);
      setViewNotice(json.data || notice);
    } catch {
      setViewNotice(notice);
    }
    setShowView(true);
  };

  const targetLabel = (audience: string) => {
    const map: Record<string, string> = {
      ALL_USERS: 'All Users',
      ALL_STUDENTS: 'All Students',
      ALL_TEACHERS: 'All Teachers',
      SPECIFIC_BATCHES: 'Batches',
      SPECIFIC_STUDENTS: 'Students',
      SPECIFIC_TEACHERS: 'Teachers',
    };
    return map[audience] || audience;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-foreground/15 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="editorial-kicker text-brass flex items-center gap-2">
            <span className="inline-block h-px w-5 bg-brass" aria-hidden="true" />
            <span>Communication · Bulletins</span>
          </p>
          <h1 className="font-display text-[30px] font-medium leading-[1.1] tracking-[-0.025em] text-foreground sm:text-[34px]">
            Notice board
          </h1>
        </div>
        <Button size="sm" onClick={openCreate} className="w-fit"><Plus className="h-4 w-4" />Add Notice</Button>
      </div>

      <Card>
        <CardHeader className="pb-3"><CardTitle>Filters</CardTitle></CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            <div className="w-full sm:flex-1 sm:min-w-[200px]"><Input placeholder="Search notices..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} /></div>
            <Select value={categoryFilter} onValueChange={(v) => { setCategoryFilter(v); setPage(1); }}>
              <SelectTrigger className="w-full sm:w-[150px]"><SelectValue placeholder="Category" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Categories</SelectItem>
                {NOTICE_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={priorityFilter} onValueChange={(v) => { setPriorityFilter(v); setPage(1); }}>
              <SelectTrigger className="w-full sm:w-[140px]"><SelectValue placeholder="Priority" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Priorities</SelectItem>
                {NOTICE_PRIORITIES.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
              <SelectTrigger className="w-full sm:w-[140px]"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Statuses</SelectItem>
                {NOTICE_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Target</TableHead>
                <TableHead>Publish Date</TableHead>
                <TableHead>Created At</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={8} className="text-center py-8"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></TableCell></TableRow>
              ) : notices.length === 0 ? (
                <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">No notices found</TableCell></TableRow>
              ) : notices.map((notice) => (
                <TableRow key={notice.id}>
                  <TableCell className="font-medium max-w-[200px] truncate">{notice.title}</TableCell>
                  <TableCell><Badge className={categoryColors[notice.category] || ''}>{notice.category}</Badge></TableCell>
                  <TableCell><Badge className={priorityColors[notice.priority] || ''}>{notice.priority}</Badge></TableCell>
                  <TableCell><Badge className={statusColors[notice.status] || ''}>{notice.status}</Badge></TableCell>
                  <TableCell className="text-sm text-muted-foreground">{targetLabel(notice.targetAudience)}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{notice.publishAt ? formatDate(notice.publishAt) : '-'}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{formatDate(notice.createdAt)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="sm" onClick={() => openView(notice)}><Eye className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="sm" onClick={() => openEdit(notice)}><Pencil className="h-4 w-4" /></Button>
                      {(notice.status === 'DRAFT' || notice.status === 'SCHEDULED') && (
                        <Button variant="ghost" size="sm" onClick={() => publishNotice(notice.id)} title="Publish"><Send className="h-4 w-4 text-pine-700 dark:text-pine-300" /></Button>
                      )}
                      {notice.status === 'DRAFT' && (
                        <Button variant="ghost" size="sm" onClick={() => scheduleNotice(notice.id)} title="Schedule"><CalendarClock className="h-4 w-4 text-primary" /></Button>
                      )}
                      {notice.status !== 'ARCHIVED' && (
                        <Button variant="ghost" size="sm" onClick={() => archiveNotice(notice.id)} title="Archive"><Archive className="h-4 w-4 text-brass-600 dark:text-brass-300" /></Button>
                      )}
                      <Button variant="ghost" size="sm" onClick={() => deleteNotice(notice.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {meta.totalPages > 1 && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">Showing {(meta.page - 1) * meta.limit + 1}-{Math.min(meta.page * meta.limit, meta.total)} of {meta.total}</p>
          <div className="flex flex-wrap gap-2 items-center">
            <Select value={String(limit)} onValueChange={(v) => { setLimit(Number(v)); setPage(1); }}>
              <SelectTrigger className="w-[80px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="20">20</SelectItem>
                <SelectItem value="50">50</SelectItem>
                <SelectItem value="100">100</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</Button>
            <Button variant="outline" size="sm" disabled={page >= meta.totalPages} onClick={() => setPage(page + 1)}>Next</Button>
          </div>
        </div>
      )}

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editId ? 'Edit' : 'Create'} Notice</DialogTitle><DialogDescription>Fill in the notice details</DialogDescription></DialogHeader>
          <div className="grid gap-4">
            <div><Label>Title *</Label><Input value={form.title || ''} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
            <div><Label>Description *</Label><Textarea rows={4} value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-2">
              <div><Label>Category</Label>
                <Select value={form.category || 'GENERAL'} onValueChange={(v) => setForm({ ...form, category: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {NOTICE_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Priority</Label>
                <Select value={form.priority || 'NORMAL'} onValueChange={(v) => setForm({ ...form, priority: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {NOTICE_PRIORITIES.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-2">
              <div><Label>Status</Label>
                <Select value={form.status || 'DRAFT'} onValueChange={(v) => setForm({ ...form, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {NOTICE_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Target Audience</Label>
                <Select value={form.targetAudience || 'ALL_USERS'} onValueChange={(v) => setForm({ ...form, targetAudience: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {TARGET_AUDIENCES.map((a) => <SelectItem key={a} value={a}>{targetLabel(a)}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            {(form.targetAudience === 'SPECIFIC_BATCHES' || form.targetAudience === 'SPECIFIC_STUDENTS' || form.targetAudience === 'SPECIFIC_TEACHERS') && (
              <div><Label>Target IDs (comma-separated)</Label><Input value={form.targetIds || ''} onChange={(e) => setForm({ ...form, targetIds: e.target.value })} placeholder="Enter IDs separated by commas" /></div>
            )}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-2">
              <div><Label>Publish At</Label><Input type="datetime-local" value={form.publishAt || ''} onChange={(e) => setForm({ ...form, publishAt: e.target.value })} /></div>
              <div><Label>Expires At</Label><Input type="datetime-local" value={form.expiresAt || ''} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} /></div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button onClick={saveNotice} disabled={saving}>{saving ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showView} onOpenChange={setShowView}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Notice Details</DialogTitle></DialogHeader>
          {viewNotice && (
            <div className="grid gap-4">
              <div><Label>Title</Label><p className="text-sm font-medium">{viewNotice.title}</p></div>
              <div><Label>Description</Label><p className="text-sm whitespace-pre-wrap">{viewNotice.description}</p></div>
              <div className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-3">
                <div><Label>Category</Label><p><Badge className={categoryColors[viewNotice.category] || ''}>{viewNotice.category}</Badge></p></div>
                <div><Label>Priority</Label><p><Badge className={priorityColors[viewNotice.priority] || ''}>{viewNotice.priority}</Badge></p></div>
                <div><Label>Status</Label><p><Badge className={statusColors[viewNotice.status] || ''}>{viewNotice.status}</Badge></p></div>
              </div>
              <div className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
                <div><Label>Target Audience</Label><p className="text-sm">{targetLabel(viewNotice.targetAudience)}</p></div>
                <div><Label>Created By</Label><p className="text-sm">{viewNotice.createdBy ? `${viewNotice.createdBy.firstName} ${viewNotice.createdBy.lastName}` : 'System'}</p></div>
              </div>
              <div className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
                <div><Label>Publish At</Label><p className="text-sm">{viewNotice.publishAt ? formatDate(viewNotice.publishAt) : '-'}</p></div>
                <div><Label>Expires At</Label><p className="text-sm">{viewNotice.expiresAt ? formatDate(viewNotice.expiresAt) : '-'}</p></div>
              </div>
              {(viewNotice.targetAudience === 'SPECIFIC_BATCHES' || viewNotice.targetAudience === 'SPECIFIC_STUDENTS' || viewNotice.targetAudience === 'SPECIFIC_TEACHERS') && viewNotice.targetIds && (
                <div><Label>Target IDs</Label><p className="break-words text-sm text-muted-foreground">{Array.isArray(viewNotice.targetIds) ? viewNotice.targetIds.join(', ') : viewNotice.targetIds}</p></div>
              )}
              <div className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
                <div><Label>Created At</Label><p className="text-sm text-muted-foreground">{formatDate(viewNotice.createdAt)}</p></div>
                <div><Label>Updated At</Label><p className="text-sm text-muted-foreground">{formatDate(viewNotice.updatedAt)}</p></div>
              </div>
            </div>
          )}
          <DialogFooter><Button variant="outline" onClick={() => setShowView(false)}>Close</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
