import { useState, useEffect } from 'react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Badge } from '../../components/ui/badge';
import {
  Card, CardContent, CardHeader, CardTitle,
} from '../../components/ui/card';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '../../components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '../../components/ui/select';
import {
  Table, TableHeader, TableBody, TableHead, TableRow, TableCell,
} from '../../components/ui/table';
import {
  Plus, Pencil, Trash2, Search, Download, Eye, Loader2,
  Play, Square, RotateCcw, XCircle, FileUp,
} from 'lucide-react';
import toast from 'react-hot-toast';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

async function fetchApi(path: string, options?: RequestInit) {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include', headers: { 'Content-Type': 'application/json', ...options?.headers }, ...options,
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Request failed');
  return json.data;
}

interface Subject { id: string; name: string; code: string }
interface Teacher { id: string; firstName: string; lastName: string; teacherId: string }
interface Batch { id: string; name: string; code: string }
interface Resource { id: string; title: string; fileName: string; fileType: string; fileSize: number; createdAt: string }

interface Lecture {
  id: string; title: string; description?: string; lectureType: string;
  scheduledAt: string; startTime?: string; endTime?: string; duration?: number;
  startedAt?: string; endedAt?: string; status: string; cancelReason?: string; joinCode?: string;
  subject: Subject; teacher: Teacher; batch: Batch;
  recording?: { id: string; status: string; duration?: number };
  resources: Resource[];
  _count?: { attendance: number };
  createdAt: string;
}

interface Meta { page: number; limit: number; total: number; totalPages: number }

const STATUS_OPTIONS = ['ALL', 'DRAFT', 'SCHEDULED', 'LIVE', 'COMPLETED', 'CANCELLED', 'RESCHEDULED'] as const;
const TYPE_OPTIONS = ['ALL', 'LIVE', 'RECORDED'] as const;

const statusVariant: Record<string, 'success' | 'secondary' | 'destructive' | 'default' | 'warning' | 'outline'> = {
  DRAFT: 'outline', SCHEDULED: 'secondary', LIVE: 'success', COMPLETED: 'default', CANCELLED: 'destructive', RESCHEDULED: 'warning',
};

export default function LecturesPage() {
  const [lectures, setLectures] = useState<Lecture[]>([]);
  const [meta, setMeta] = useState<Meta>({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ status: 'ALL', type: 'ALL', subjectId: '', batchId: '' });
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [sortBy, setSortBy] = useState('scheduledAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);

  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const [viewLecture, setViewLecture] = useState<Lecture | null>(null);
  const [showView, setShowView] = useState(false);
  const [showResources, setShowResources] = useState(false);

  const [showReschedule, setShowReschedule] = useState(false);
  const [rescheduleLecture, setRescheduleLecture] = useState<Lecture | null>(null);
  const [rescheduleForm, setRescheduleForm] = useState<Record<string, string>>({});

  const [showCancel, setShowCancel] = useState(false);
  const [cancelLecture, setCancelLecture] = useState<Lecture | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  const [exporting, setExporting] = useState(false);

  function buildQuery(extra: Record<string, string> = {}) {
    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('limit', String(limit));
    if (search) params.set('search', search);
    if (filters.status !== 'ALL') params.set('status', filters.status);
    if (filters.type !== 'ALL') params.set('lectureType', filters.type);
    if (filters.subjectId) params.set('subjectId', filters.subjectId);
    if (filters.batchId) params.set('batchId', filters.batchId);
    params.set('sortBy', sortBy);
    params.set('sortOrder', sortOrder);
    Object.entries(extra).forEach(([k, v]) => params.set(k, v));
    return params.toString();
  }

  function fetchLectures() {
    const qs = buildQuery();
    setLoading(true);
    fetch(`${API_BASE}/lectures?${qs}`, { credentials: 'include' })
      .then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.error); setLectures(j.data || []); if (j.meta) setMeta(j.meta); })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => { fetchLectures(); }, [page, limit, search, filters, sortBy, sortOrder]);

  useEffect(() => {
    fetchApi('/subjects?limit=1000').then(setSubjects).catch(() => {});
    fetchApi('/teachers?limit=1000').then(setTeachers).catch(() => {});
    fetchApi('/batches?limit=1000').then(setBatches).catch(() => {});
  }, []);

  function openCreate() {
    setEditId(null);
    setForm({ title: '', description: '', subjectId: '', teacherId: '', batchId: '', lectureType: 'LIVE', scheduledAt: '', startTime: '09:00', endTime: '10:00' });
    setShowForm(true);
  }

  function openEdit(l: Lecture) {
    setEditId(l.id);
    setForm({
      title: l.title, description: l.description || '',
      subjectId: l.subject.id, teacherId: l.teacher.id, batchId: l.batch.id,
      lectureType: l.lectureType, scheduledAt: l.scheduledAt.slice(0, 16), startTime: l.startTime || '', endTime: l.endTime || '',
    });
    setShowForm(true);
  }

  async function save() {
    setSaving(true);
    try {
      const body: Record<string, any> = { ...form };
      if (!body.description) delete body.description;
      if (editId) {
        await fetchApi(`/lectures/${editId}`, { method: 'PUT', body: JSON.stringify(body) });
        toast.success('Lecture updated');
      } else {
        await fetchApi('/lectures', { method: 'POST', body: JSON.stringify(body) });
        toast.success('Lecture created');
      }
      setShowForm(false);
      fetchLectures();
    } catch (err: any) { toast.error(err.message); }
    finally { setSaving(false); }
  }

  async function handleStart(id: string) {
    try { await fetchApi(`/lectures/${id}/start`, { method: 'POST' }); toast.success('Class started'); fetchLectures(); }
    catch (err: any) { toast.error(err.message); }
  }

  async function handleEnd(id: string) {
    try { await fetchApi(`/lectures/${id}/end`, { method: 'POST' }); toast.success('Class ended'); fetchLectures(); }
    catch (err: any) { toast.error(err.message); }
  }

  async function handleDelete(id: string) {
    if (!confirm('Cancel this lecture?')) return;
    try { await fetchApi(`/lectures/${id}`, { method: 'DELETE' }); toast.success('Lecture cancelled'); fetchLectures(); }
    catch (err: any) { toast.error(err.message); }
  }

  function openReschedule(l: Lecture) {
    setRescheduleLecture(l);
    setRescheduleForm({ scheduledAt: l.scheduledAt.slice(0, 16), startTime: l.startTime || '09:00', endTime: l.endTime || '10:00', reason: '' });
    setShowReschedule(true);
  }

  async function saveReschedule() {
    if (!rescheduleLecture) return;
    setSaving(true);
    try {
      const body: Record<string, any> = { ...rescheduleForm };
      if (!body.reason) delete body.reason;
      await fetchApi(`/lectures/${rescheduleLecture.id}/reschedule`, { method: 'POST', body: JSON.stringify(body) });
      toast.success('Lecture rescheduled');
      setShowReschedule(false);
      fetchLectures();
    } catch (err: any) { toast.error(err.message); }
    finally { setSaving(false); }
  }

  function openCancel(l: Lecture) { setCancelLecture(l); setCancelReason(''); setShowCancel(true); }

  async function saveCancel() {
    if (!cancelLecture) return;
    try {
      await fetchApi(`/lectures/${cancelLecture.id}/cancel`, { method: 'POST', body: JSON.stringify({ reason: cancelReason || undefined }) });
      toast.success('Lecture cancelled');
      setShowCancel(false);
      fetchLectures();
    } catch (err: any) { toast.error(err.message); }
  }

  function openView(l: Lecture) { setViewLecture(l); setShowView(true); }
  function openResources(l: Lecture) { setViewLecture(l); setShowResources(true); }

  async function handleExport() {
    setExporting(true);
    try {
      const res = await fetch(`${API_BASE}/lectures/export?${buildQuery({ format: 'csv' })}`, { credentials: 'include' });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'lectures.csv'; a.click();
      toast.success('Export downloaded');
    } catch (err: any) { toast.error(err.message); }
    finally { setExporting(false); }
  }

  function handleSort(column: string) {
    if (sortBy === column) setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    else { setSortBy(column); setSortOrder('asc'); }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-foreground/15 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="editorial-kicker text-brass flex items-center gap-2">
            <span className="inline-block h-px w-5 bg-brass" aria-hidden="true" />
            <span>Academic delivery · Sessions</span>
          </p>
          <h1 className="font-display text-[30px] font-medium leading-[1.1] tracking-[-0.025em] text-foreground sm:text-[34px]">
            Lecture management
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={handleExport} disabled={exporting}>
            <Download className="h-4 w-4" /> Export
          </Button>
          <Button onClick={openCreate}><Plus className="h-4 w-4" /> Create Lecture</Button>
        </div>
      </div>

      <Card>
        <CardHeader><CardTitle>Filters</CardTitle></CardHeader>
        <CardContent>
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:gap-4">
            <div className="relative w-full sm:flex-1 sm:min-w-[200px]">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search lectures..." className="pl-10" value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
            </div>
            <div className="w-full sm:w-36">
              <Select value={filters.status} onValueChange={(v) => { setFilters({ ...filters, status: v }); setPage(1); }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((s) => (<SelectItem key={s} value={s}>{s}</SelectItem>))}
                </SelectContent>
              </Select>
            </div>
            <div className="w-full sm:w-32">
              <Select value={filters.type} onValueChange={(v) => { setFilters({ ...filters, type: v }); setPage(1); }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {TYPE_OPTIONS.map((t) => (<SelectItem key={t} value={t}>{t}</SelectItem>))}
                </SelectContent>
              </Select>
            </div>
            <div className="w-full sm:w-44">
              <Select value={filters.subjectId} onValueChange={(v) => { setFilters({ ...filters, subjectId: v === '__NONE__' ? '' : v }); setPage(1); }}>
                <SelectTrigger><SelectValue placeholder="Subject" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__NONE__">All Subjects</SelectItem>
                  {subjects.map((s) => (<SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>))}
                </SelectContent>
              </Select>
            </div>
            <div className="w-full sm:w-44">
              <Select value={filters.batchId} onValueChange={(v) => { setFilters({ ...filters, batchId: v === '__NONE__' ? '' : v }); setPage(1); }}>
                <SelectTrigger><SelectValue placeholder="Batch" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__NONE__">All Batches</SelectItem>
                  {batches.map((b) => (<SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="cursor-pointer" onClick={() => handleSort('title')}>Title {sortBy === 'title' ? (sortOrder === 'asc' ? '↑' : '↓') : ''}</TableHead>
                <TableHead>Subject</TableHead>
                <TableHead>Teacher</TableHead>
                <TableHead>Batch</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="cursor-pointer" onClick={() => handleSort('scheduledAt')}>Date {sortBy === 'scheduledAt' ? (sortOrder === 'asc' ? '↑' : '↓') : ''}</TableHead>
                <TableHead>Time</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Att.</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={10} className="text-center py-8"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></TableCell></TableRow>
              ) : lectures.length === 0 ? (
                <TableRow><TableCell colSpan={10} className="text-center py-8 text-muted-foreground">No lectures found</TableCell></TableRow>
              ) : lectures.map((l) => (
                <TableRow key={l.id}>
                  <TableCell className="font-medium max-w-[200px] truncate">{l.title}</TableCell>
                  <TableCell>{l.subject.name}</TableCell>
                  <TableCell>{l.teacher.firstName} {l.teacher.lastName}</TableCell>
                  <TableCell>{l.batch.name}</TableCell>
                  <TableCell><Badge variant={l.lectureType === 'LIVE' ? 'success' : 'secondary'}>{l.lectureType}</Badge></TableCell>
                  <TableCell className="text-sm">{new Date(l.scheduledAt).toLocaleDateString()}</TableCell>
                  <TableCell className="text-sm">{l.startTime && l.endTime ? `${l.startTime}-${l.endTime}` : '-'}</TableCell>
                  <TableCell>
                    <Badge variant={statusVariant[l.status] || 'default'}>{l.status}</Badge>
                    {l.status === 'RESCHEDULED' && l.cancelReason && <span className="text-xs text-muted-foreground ml-1">({l.cancelReason})</span>}
                  </TableCell>
                  <TableCell className="text-sm">{l._count?.attendance || 0}</TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" onClick={() => openView(l)}><Eye className="h-4 w-4" /></Button>
                      {l.status === 'SCHEDULED' && (
                        <>
                          <Button variant="ghost" size="icon" onClick={() => openEdit(l)} title="Edit"><Pencil className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="icon" onClick={() => handleStart(l.id)} title="Start Class"><Play className="h-4 w-4 text-pine-700 dark:text-pine-300" /></Button>
                          <Button variant="ghost" size="icon" onClick={() => openReschedule(l)} title="Reschedule"><RotateCcw className="h-4 w-4 text-brass-600 dark:text-brass-300" /></Button>
                          <Button variant="ghost" size="icon" onClick={() => openCancel(l)} title="Cancel"><XCircle className="h-4 w-4 text-oxblood-600 dark:text-oxblood-300" /></Button>
                          <Button variant="ghost" size="icon" onClick={() => openResources(l)} title="Resources"><FileUp className="h-4 w-4" /></Button>
                        </>
                      )}
                      {l.status === 'LIVE' && (
                        <Button variant="ghost" size="icon" onClick={() => handleEnd(l.id)} title="End Class"><Square className="h-4 w-4 text-oxblood-600 dark:text-oxblood-300" /></Button>
                      )}
                      {(l.status === 'COMPLETED' || l.status === 'CANCELLED' || l.status === 'RESCHEDULED') && (
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(l.id)} title="Delete"><Trash2 className="h-4 w-4" /></Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm text-muted-foreground">
          Showing {(meta.page - 1) * meta.limit + 1}-{Math.min(meta.page * meta.limit, meta.total)} of {meta.total}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={String(limit)} onValueChange={(v) => { setLimit(Number(v)); setPage(1); }}>
            <SelectTrigger className="w-20"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="20">20</SelectItem>
              <SelectItem value="50">50</SelectItem>
              <SelectItem value="100">100</SelectItem>
            </SelectContent>
          </Select>
          <div className="flex gap-1">
            <Button variant="outline" size="sm" disabled={meta.page <= 1} onClick={() => setPage(meta.page - 1)}>Prev</Button>
            <span className="px-3 py-1 text-sm self-center">{meta.page} / {meta.totalPages}</span>
            <Button variant="outline" size="sm" disabled={meta.page >= meta.totalPages} onClick={() => setPage(meta.page + 1)}>Next</Button>
          </div>
        </div>
      </div>

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-xl">
          <DialogHeader><DialogTitle>{editId ? 'Edit Lecture' : 'Create Lecture'}</DialogTitle></DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label>Title *</Label>
              <Input value={form.title || ''} onChange={(e) => setForm({ ...form, title: e.target.value })} maxLength={200} required />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Input value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={1000} />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label>Subject *</Label>
                <Select value={form.subjectId} onValueChange={(v) => setForm({ ...form, subjectId: v })}>
                  <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>
                    {subjects.map((s) => (<SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Teacher *</Label>
                <Select value={form.teacherId} onValueChange={(v) => setForm({ ...form, teacherId: v })}>
                  <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>
                    {teachers.map((t) => (<SelectItem key={t.id} value={t.id}>{t.firstName} {t.lastName}</SelectItem>))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Batch *</Label>
                <Select value={form.batchId} onValueChange={(v) => setForm({ ...form, batchId: v })}>
                  <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>
                    {batches.map((b) => (<SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Type</Label>
                <Select value={form.lectureType || 'LIVE'} onValueChange={(v) => setForm({ ...form, lectureType: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="LIVE">Live</SelectItem>
                    <SelectItem value="RECORDED">Recorded</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Scheduled Date/Time *</Label>
                <Input type="datetime-local" value={form.scheduledAt || ''} onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })} required />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Start Time</Label>
                <Input type="time" value={form.startTime || ''} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>End Time</Label>
                <Input type="time" value={form.endTime || ''} onChange={(e) => setForm({ ...form, endTime: e.target.value })} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button onClick={save} disabled={saving}>{saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}{editId ? 'Update' : 'Create'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showView} onOpenChange={setShowView}>
        <DialogContent className="max-w-xl">
          <DialogHeader><DialogTitle>Lecture Details</DialogTitle></DialogHeader>
          {viewLecture && (
            <div className="grid grid-cols-1 gap-3 py-4 sm:grid-cols-2 sm:gap-4">
              <div className="sm:col-span-2"><Label>Title</Label><p className="font-medium break-words">{viewLecture.title}</p></div>
              {viewLecture.description && <div className="sm:col-span-2"><Label>Description</Label><p className="break-words">{viewLecture.description}</p></div>}
              <div><Label>Subject</Label><p>{viewLecture.subject.name}</p></div>
              <div><Label>Teacher</Label><p>{viewLecture.teacher.firstName} {viewLecture.teacher.lastName}</p></div>
              <div><Label>Batch</Label><p>{viewLecture.batch.name}</p></div>
              <div><Label>Type</Label><p>{viewLecture.lectureType}</p></div>
              <div><Label>Scheduled</Label><p>{new Date(viewLecture.scheduledAt).toLocaleString()}</p></div>
              <div><Label>Time</Label><p>{viewLecture.startTime && viewLecture.endTime ? `${viewLecture.startTime} - ${viewLecture.endTime}` : '-'}</p></div>
              <div><Label>Duration</Label><p>{viewLecture.duration ? `${viewLecture.duration} min` : '-'}</p></div>
              <div><Label>Status</Label><Badge variant={statusVariant[viewLecture.status] || 'default'}>{viewLecture.status}</Badge></div>
              {viewLecture.joinCode && <div><Label>Join Code</Label><p className="font-mono">{viewLecture.joinCode}</p></div>}
              {viewLecture.cancelReason && <div className="sm:col-span-2"><Label>Cancel Reason</Label><p className="text-destructive break-words">{viewLecture.cancelReason}</p></div>}
              <div><Label>Attendance</Label><p>{viewLecture._count?.attendance || 0}</p></div>
              <div><Label>Resources</Label><p>{viewLecture.resources.length}</p></div>
              {viewLecture.recording && <div><Label>Recording</Label><p>{viewLecture.recording.status}</p></div>}
            </div>
          )}
          <DialogFooter><Button variant="outline" onClick={() => setShowView(false)}>Close</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showReschedule} onOpenChange={setShowReschedule}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Reschedule Lecture</DialogTitle></DialogHeader>
          {rescheduleLecture && (
            <div className="py-4 space-y-4">
              <p className="text-sm text-muted-foreground">Rescheduling: {rescheduleLecture.title}</p>
              <div className="space-y-2">
                <Label>New Date/Time *</Label>
                <Input type="datetime-local" value={rescheduleForm.scheduledAt || ''}
                  onChange={(e) => setRescheduleForm({ ...rescheduleForm, scheduledAt: e.target.value })} required />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Start Time *</Label>
                  <Input type="time" value={rescheduleForm.startTime || ''}
                    onChange={(e) => setRescheduleForm({ ...rescheduleForm, startTime: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>End Time *</Label>
                  <Input type="time" value={rescheduleForm.endTime || ''}
                    onChange={(e) => setRescheduleForm({ ...rescheduleForm, endTime: e.target.value })} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Reason</Label>
                <Input value={rescheduleForm.reason || ''} onChange={(e) => setRescheduleForm({ ...rescheduleForm, reason: e.target.value })} />
              </div>
              <Button onClick={saveReschedule} disabled={saving}>{saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}Confirm</Button>
            </div>
          )}
          <DialogFooter><Button variant="outline" onClick={() => setShowReschedule(false)}>Cancel</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showCancel} onOpenChange={setShowCancel}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Cancel Lecture</DialogTitle></DialogHeader>
          {cancelLecture && (
            <div className="py-4 space-y-4">
              <p className="text-sm text-muted-foreground">Cancelling: {cancelLecture.title}</p>
              <div className="space-y-2">
                <Label>Reason</Label>
                <Input value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} placeholder="Why is this being cancelled?" />
              </div>
              <Button variant="destructive" onClick={saveCancel}>Confirm Cancel</Button>
            </div>
          )}
          <DialogFooter><Button variant="outline" onClick={() => setShowCancel(false)}>Close</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showResources} onOpenChange={setShowResources}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Resources</DialogTitle></DialogHeader>
          {viewLecture && (
            <div className="py-4 space-y-4">
              {viewLecture.resources.length === 0 ? <p className="text-sm text-muted-foreground">No resources</p> : (
                <div className="space-y-2">
                  {viewLecture.resources.map((r) => (
                    <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-border p-2.5">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{r.title}</p>
                        <p className="truncate text-xs text-muted-foreground">{r.fileName} ({r.fileType})</p>
                      </div>
                      <span className="shrink-0 text-xs text-muted-foreground">{r.fileSize ? `${(r.fileSize / 1024).toFixed(1)}KB` : ''}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          <DialogFooter><Button variant="outline" onClick={() => setShowResources(false)}>Close</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
