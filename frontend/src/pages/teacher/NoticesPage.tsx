import { useState, useEffect } from 'react';
import { Megaphone, Search, Plus, Eye, Pencil, Trash2, Send, Archive, Loader2, Filter } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Textarea } from '../../components/ui/textarea';
import { Badge } from '../../components/ui/badge';
import { Card, CardContent, CardHeader } from '../../components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../../components/ui/dialog';
import { Label } from '../../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import toast from 'react-hot-toast';
import { DashboardHero } from '@/components/dashboard/DashboardPrimitives';

const API_BASE = '/api/v1/communication';

const NOTICE_CATEGORIES = [
  { value: 'GENERAL', label: 'General' },
  { value: 'ACADEMIC', label: 'Academic' },
  { value: 'EXAMINATION', label: 'Examination' },
  { value: 'ASSIGNMENT', label: 'Assignment' },
  { value: 'ATTENDANCE', label: 'Attendance' },
  { value: 'EVENT', label: 'Event' },
  { value: 'PLACEMENT', label: 'Placement' },
  { value: 'SYSTEM', label: 'System' },
  { value: 'EMERGENCY', label: 'Emergency' },
] as const;

const NOTICE_PRIORITIES = ['LOW', 'NORMAL', 'HIGH', 'URGENT'] as const;
const TARGET_AUDIENCES = [
  { value: 'ALL_STUDENTS', label: 'All Students' },
  { value: 'SPECIFIC_BATCHES', label: 'Specific Batches' },
  { value: 'SPECIFIC_STUDENTS', label: 'Specific Students' },
] as const;

const STATUS_VARIANTS: Record<string, 'secondary' | 'success' | 'default' | 'warning' | 'destructive'> = {
  DRAFT: 'secondary',
  PUBLISHED: 'success',
  SCHEDULED: 'default',
  EXPIRED: 'warning',
  ARCHIVED: 'destructive',
};

const PRIORITY_VARIANTS: Record<string, 'secondary' | 'default' | 'warning' | 'destructive'> = {
  LOW: 'secondary',
  NORMAL: 'default',
  HIGH: 'warning',
  URGENT: 'destructive',
};

const CATEGORY_VARIANTS: Record<string, 'secondary' | 'default' | 'success' | 'destructive'> = {
  GENERAL: 'secondary',
  ACADEMIC: 'default',
  EXAMINATION: 'success',
  ASSIGNMENT: 'default',
  ATTENDANCE: 'success',
  EVENT: 'destructive',
  PLACEMENT: 'success',
  SYSTEM: 'secondary',
  EMERGENCY: 'destructive',
};

type Notice = {
  id: string; title: string; description: string; category: string; priority: string;
  status: string; targetAudience: string; targetIds?: string;
  postedBy?: { id: string; username: string };
  publishAt?: string; expiresAt?: string; createdAt: string; updatedAt: string;
};

type Meta = { page: number; limit: number; total: number; totalPages: number };

async function fetchApi(path: string, options?: RequestInit) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = getCsrfToken();
  if (token) headers['X-CSRF-Token'] = token;
  const res = await fetch(path, { credentials: 'include', headers, ...options });
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || 'Request failed');
  return json;
}

function getCsrfToken() {
  const m = document.cookie.match(/(?:^|;\s*)csrf-token=([^;]*)/);
  return m ? decodeURIComponent(m[1]) : undefined;
}

const defaultForm = {
  title: '', description: '', category: 'GENERAL', priority: 'NORMAL',
  status: 'DRAFT', targetAudience: 'ALL_STUDENTS', targetIds: '',
  publishAt: '', expiresAt: '',
};

export default function NoticesPage() {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [meta, setMeta] = useState<Meta>({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(defaultForm);
  const [editId, setEditId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [viewNotice, setViewNotice] = useState<Notice | null>(null);
  const [showView, setShowView] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const fetchNotices = async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (search) sp.set('search', search);
      if (categoryFilter !== 'ALL') sp.set('category', categoryFilter);
      const json = await fetchApi(`${API_BASE}/teacher/notices?${sp}`);
      if (json.success) { setNotices(json.data); setMeta(json.meta); }
    } catch { toast.error('Failed to load notices'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchNotices(); }, [page, limit, categoryFilter]);

  useEffect(() => {
    const timer = setTimeout(() => { if (search !== undefined) { setPage(1); fetchNotices(); } }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  const openCreate = () => { setForm(defaultForm); setEditId(null); setShowForm(true); };
  const openEdit = (n: Notice) => {
    setEditId(n.id);
    setForm({
      title: n.title, description: n.description, category: n.category,
      priority: n.priority, status: n.status, targetAudience: n.targetAudience,
      targetIds: n.targetIds || '', publishAt: n.publishAt ? n.publishAt.slice(0, 16) : '',
      expiresAt: n.expiresAt ? n.expiresAt.slice(0, 16) : '',
    });
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.title.trim()) { toast.error('Title is required'); return; }
    if (!form.description.trim()) { toast.error('Description is required'); return; }
    setSaving(true);
    try {
      const body = {
        ...form,
        publishAt: form.publishAt || null,
        expiresAt: form.expiresAt || null,
        targetIds: form.targetIds ? form.targetIds.split(',').map(t => t.trim()).filter(Boolean) : [],
      };
      if (editId) {
        const json = await fetchApi(`${API_BASE}/teacher/notices/${editId}`, { method: 'PUT', body: JSON.stringify(body) });
        if (json.success) toast.success('Notice updated');
      } else {
        const json = await fetchApi(`${API_BASE}/teacher/notices`, { method: 'POST', body: JSON.stringify(body) });
        if (json.success) toast.success('Notice created');
      }
      setShowForm(false);
      fetchNotices();
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  };

  const handlePublish = async (id: string) => {
    try {
      const json = await fetchApi(`${API_BASE}/teacher/notices/${id}/publish`, { method: 'POST' });
      if (json.success) { toast.success('Notice published'); fetchNotices(); }
    } catch { toast.error('Publish failed'); }
  };

  const handleArchive = async (id: string) => {
    try {
      const json = await fetchApi(`${API_BASE}/teacher/notices/${id}/archive`, { method: 'POST' });
      if (json.success) { toast.success('Notice archived'); fetchNotices(); }
    } catch { toast.error('Archive failed'); }
  };

  const handleDelete = async (id: string) => {
    try {
      const json = await fetchApi(`${API_BASE}/teacher/notices/${id}`, { method: 'DELETE' });
      if (json.success) { toast.success('Notice deleted'); fetchNotices(); }
    } catch { toast.error('Delete failed'); }
  };

  return (
    <div className="space-y-6">
      <DashboardHero
        eyebrow="Circulars & bulletins"
        title="Class Notices"
        description="Post announcements and academic bulletins for your cohorts."
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => setShowFilters(!showFilters)}>
              <Filter className="h-4 w-4 text-brass" /> Filters
            </Button>
            <Button size="sm" onClick={openCreate}>
              <Plus className="h-4 w-4" /> Create Notice
            </Button>
          </div>
        }
      />

      <Card>
        <CardHeader className="border-b border-border pb-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative w-full sm:min-w-[200px] sm:flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input className="pl-9" placeholder="Search notices..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <Select value={String(limit)} onValueChange={(v) => { setLimit(Number(v)); setPage(1); }}>
              <SelectTrigger className="w-full sm:w-24"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="20">20</SelectItem>
                <SelectItem value="50">50</SelectItem>
                <SelectItem value="100">100</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {showFilters && (
            <div className="mt-3 flex flex-wrap gap-3">
              <Select value={categoryFilter} onValueChange={(v) => { setCategoryFilter(v); setPage(1); }}>
                <SelectTrigger className="w-full sm:w-48"><SelectValue placeholder="Category" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Categories</SelectItem>
                  {NOTICE_CATEGORIES.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          )}
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
          ) : notices.length === 0 ? (
            <div className="m-5 flex flex-col items-center justify-center rounded-sm border border-dashed border-border bg-secondary/35 py-12 text-center">
              <Megaphone className="mb-3 h-8 w-8 text-brass/70" />
              <p className="font-mono text-xs text-muted-foreground">No notices yet</p>
              <Button variant="outline" size="sm" className="mt-4" onClick={openCreate}>
                <Plus className="h-4 w-4" /> Create First Notice
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Target</TableHead>
                  <TableHead>Publish Date</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {notices.map((n) => (
                  <TableRow key={n.id}>
                    <TableCell className="max-w-xs truncate font-medium text-foreground">{n.title}</TableCell>
                    <TableCell><Badge variant={CATEGORY_VARIANTS[n.category] || 'secondary'}>{n.category}</Badge></TableCell>
                    <TableCell><Badge variant={PRIORITY_VARIANTS[n.priority] || 'secondary'}>{n.priority}</Badge></TableCell>
                    <TableCell><Badge variant={STATUS_VARIANTS[n.status] || 'secondary'}>{n.status}</Badge></TableCell>
                    <TableCell className="text-[12.5px] text-muted-foreground">{n.targetAudience.replace(/_/g, ' ')}</TableCell>
                    <TableCell className="font-mono text-[12px] text-muted-foreground tabular-nums">{n.publishAt ? new Date(n.publishAt).toLocaleDateString() : '-'}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" aria-label="View notice" title="View" onClick={() => { setViewNotice(n); setShowView(true); }}><Eye className="h-4 w-4" /></Button>
                        {n.status === 'DRAFT' && <><Button variant="ghost" size="sm" aria-label="Edit notice" title="Edit" onClick={() => openEdit(n)}><Pencil className="h-4 w-4" /></Button><Button variant="ghost" size="sm" aria-label="Publish notice" title="Publish" onClick={() => handlePublish(n.id)}><Send className="h-4 w-4 text-pine-700 dark:text-pine-300" /></Button></>}
                        {n.status === 'PUBLISHED' && <Button variant="ghost" size="sm" aria-label="Archive notice" title="Archive" onClick={() => handleArchive(n.id)}><Archive className="h-4 w-4" /></Button>}
                        {(n.status === 'DRAFT' || n.status === 'ARCHIVED') && <Button variant="ghost" size="sm" aria-label="Delete notice" title="Delete" onClick={() => handleDelete(n.id)}><Trash2 className="h-4 w-4 text-oxblood-600 dark:text-oxblood-300" /></Button>}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          {meta.totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-5 py-3.5">
              <p className="font-mono text-[11.5px] text-muted-foreground tabular-nums">Page {page} of {meta.totalPages} ({meta.total} total)</p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
                <Button variant="outline" size="sm" disabled={page >= meta.totalPages} onClick={() => setPage(p => p + 1)}>Next</Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>{editId ? 'Edit Notice' : 'Create Notice'}</DialogTitle></DialogHeader>
          <div className="max-h-[60vh] space-y-4 overflow-y-auto pr-1">
            <div className="space-y-1.5">
              <Label>Title *</Label>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} maxLength={200} />
            </div>
            <div className="space-y-1.5">
              <Label>Description *</Label>
              <Textarea rows={5} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={5000} />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {NOTICE_CATEGORIES.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Priority</Label>
                <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {NOTICE_PRIORITIES.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Target Audience</Label>
                <Select value={form.targetAudience} onValueChange={(v) => setForm({ ...form, targetAudience: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {TARGET_AUDIENCES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Target IDs (comma-separated)</Label>
                <Input value={form.targetIds} onChange={(e) => setForm({ ...form, targetIds: e.target.value })} placeholder="batch/student IDs" />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Publish Date/Time</Label>
                <Input type="datetime-local" value={form.publishAt} onChange={(e) => setForm({ ...form, publishAt: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Expiry Date/Time</Label>
                <Input type="datetime-local" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : editId ? 'Update' : 'Create'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showView} onOpenChange={setShowView}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{viewNotice?.title}</DialogTitle></DialogHeader>
          {viewNotice && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <Badge variant={CATEGORY_VARIANTS[viewNotice.category] || 'secondary'}>{viewNotice.category}</Badge>
                <Badge variant={PRIORITY_VARIANTS[viewNotice.priority] || 'secondary'}>{viewNotice.priority}</Badge>
                <Badge variant={STATUS_VARIANTS[viewNotice.status] || 'secondary'}>{viewNotice.status}</Badge>
              </div>
              <p className="whitespace-pre-wrap text-[13.5px] leading-relaxed text-foreground">{viewNotice.description}</p>
              <div className="space-y-1 border-t border-border pt-3 font-mono text-[11.5px] text-muted-foreground">
                <p className="break-words">Target: {viewNotice.targetAudience.replace(/_/g, ' ')}{viewNotice.targetIds ? ` - ${viewNotice.targetIds}` : ''}</p>
                <p>Created: {new Date(viewNotice.createdAt).toLocaleString()}</p>
                {viewNotice.publishAt && <p>Publish: {new Date(viewNotice.publishAt).toLocaleString()}</p>}
                {viewNotice.expiresAt && <p>Expires: {new Date(viewNotice.expiresAt).toLocaleString()}</p>}
                {viewNotice.postedBy && <p>Posted by: {viewNotice.postedBy.username}</p>}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
