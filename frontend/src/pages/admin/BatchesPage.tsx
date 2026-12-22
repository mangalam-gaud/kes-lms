import { useState, useEffect } from 'react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Badge } from '../../components/ui/badge';
import {
  Card, CardContent, CardHeader, CardTitle,
} from '../../components/ui/card';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '../../components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '../../components/ui/select';
import {
  Table, TableHeader, TableBody, TableHead, TableRow, TableCell,
} from '../../components/ui/table';
import {
  Plus, Pencil, Trash2, Search, RotateCcw, Download, Eye, Loader2, Users, BookOpen, GraduationCap,
} from 'lucide-react';
import toast from 'react-hot-toast';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

async function fetchApi(path: string, options?: RequestInit) {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Request failed');
  return json.data;
}

interface Course { id: string; name: string }
interface Semester { id: string; name: string }
interface StudentProfile { id: string; rollNumber: string; user: { firstName: string; lastName: string; email: string } }
interface TeacherProfile { id: string; firstName: string; lastName: string; teacherId: string }
interface Subject { id: string; name: string; code: string }
interface BatchStudent { id: string; rollNumber: string; student: StudentProfile }
interface BatchTeacher { id: string; teacher: TeacherProfile }
interface BatchSubject { id: string; subject: Subject }

interface Batch {
  id: string; name: string; code: string; description?: string;
  status: string; startDate?: string; endDate?: string;
  course?: Course; semester?: Semester;
  students: BatchStudent[]; teachers: BatchTeacher[]; subjects: BatchSubject[];
  createdAt: string; deletedAt?: string;
}

interface Meta { page: number; limit: number; total: number; totalPages: number }

const STATUS_OPTIONS = ['ALL', 'UPCOMING', 'ACTIVE', 'COMPLETED', 'ARCHIVED', 'DELETED'] as const;

const statusBadgeVariant: Record<string, 'success' | 'secondary' | 'destructive' | 'default' | 'warning' | 'outline'> = {
  UPCOMING: 'secondary', ACTIVE: 'success', COMPLETED: 'default', ARCHIVED: 'outline', DELETED: 'warning',
};

function BatchFormFields({ form, setForm, courses, semesters }: {
  form: Record<string, string>; setForm: (v: Record<string, string>) => void;
  courses: Course[]; semesters: Semester[];
}) {
  const update = (key: string, value: string) => setForm({ ...form, [key]: value });
  const filteredSemesters = semesters.filter((s) => !form.courseId || s.id.startsWith(''));
  return (
    <div className="grid gap-4 py-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="name">Batch Name *</Label>
          <Input id="name" value={form.name || ''} onChange={(e) => update('name', e.target.value)} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="code">Batch Code *</Label>
          <Input id="code" value={form.code || ''} onChange={(e) => update('code', e.target.value)} required />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Input id="description" value={form.description || ''} onChange={(e) => update('description', e.target.value)} />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="courseId">Course</Label>
          <Select value={form.courseId || ''} onValueChange={(v) => update('courseId', v === '__NONE__' ? '' : v)}>
            <SelectTrigger><SelectValue placeholder="Select course" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="__NONE__">None</SelectItem>
              {courses.map((c) => (<SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="semesterId">Semester</Label>
          <Select value={form.semesterId || ''} onValueChange={(v) => update('semesterId', v === '__NONE__' ? '' : v)}>
            <SelectTrigger><SelectValue placeholder="Select semester" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="__NONE__">None</SelectItem>
              {filteredSemesters.map((s) => (<SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="status">Status</Label>
          <Select value={form.status || 'UPCOMING'} onValueChange={(v) => update('status', v)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.filter((s) => s !== 'ALL' && s !== 'DELETED').map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="startDate">Start Date</Label>
          <Input id="startDate" type="date" value={form.startDate || ''} onChange={(e) => update('startDate', e.target.value)} />
        </div>
      </div>
      {form.startDate && (
        <div className="space-y-2">
          <Label htmlFor="endDate">End Date</Label>
          <Input id="endDate" type="date" value={form.endDate || ''} onChange={(e) => update('endDate', e.target.value)} />
        </div>
      )}
    </div>
  );
}

export default function BatchesPage() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [meta, setMeta] = useState<Meta>({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ status: 'ALL', courseId: '', includeDeleted: false });
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const [courses, setCourses] = useState<Course[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [allStudents, setAllStudents] = useState<any[]>([]);
  const [allTeachers, setAllTeachers] = useState<any[]>([]);
  const [allSubjects, setAllSubjects] = useState<any[]>([]);

  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const [viewBatch, setViewBatch] = useState<Batch | null>(null);
  const [showView, setShowView] = useState(false);

  const [showAssignStudents, setShowAssignStudents] = useState(false);
  const [showAssignTeachers, setShowAssignTeachers] = useState(false);
  const [showAssignSubjects, setShowAssignSubjects] = useState(false);
  const [assignBatch, setAssignBatch] = useState<Batch | null>(null);
  const [assignStudentIds, setAssignStudentIds] = useState<string[]>([]);
  const [assignTeacherIds, setAssignTeacherIds] = useState<string[]>([]);
  const [assignSubjectIds, setAssignSubjectIds] = useState<string[]>([]);

  const [exporting, setExporting] = useState(false);

  function buildQuery(extra: Record<string, string> = {}) {
    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('limit', String(limit));
    if (search) params.set('search', search);
    if (filters.status !== 'ALL') params.set('status', filters.status);
    if (filters.courseId) params.set('courseId', filters.courseId);
    if (filters.includeDeleted) params.set('includeDeleted', 'true');
    params.set('sortBy', sortBy);
    params.set('sortOrder', sortOrder);
    Object.entries(extra).forEach(([k, v]) => params.set(k, v));
    return params.toString();
  }

  useEffect(() => {
    const params = new URLSearchParams(buildQuery());
    const queryStr = params.toString();
    setLoading(true);
    fetch(`${API_BASE}/batches?${queryStr}`, { credentials: 'include' })
      .then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.error); setBatches(j.data || []); if (j.meta) setMeta(j.meta); })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, [page, limit, search, filters, sortBy, sortOrder]);

  useEffect(() => {
    fetchApi('/courses?limit=100').then(setCourses).catch(() => {});
    fetchApi('/semesters?limit=100').then(setSemesters).catch(() => {});
    fetchApi('/students?limit=1000').then((d: any) => setAllStudents(d)).catch(() => {});
    fetchApi('/teachers?limit=1000').then((d: any) => setAllTeachers(d)).catch(() => {});
    fetchApi('/subjects?limit=1000').then(setAllSubjects).catch(() => {});
  }, []);

  async function openCreate() {
    setEditId(null);
    setForm({ name: '', code: '', description: '', courseId: '', semesterId: '', status: 'UPCOMING', startDate: '', endDate: '' });
    setShowForm(true);
  }

  async function openEdit(batch: Batch) {
    setEditId(batch.id);
    setForm({
      name: batch.name, code: batch.code, description: batch.description || '',
      courseId: batch.course?.id || '', semesterId: batch.semester?.id || '',
      status: batch.status,
      startDate: batch.startDate ? batch.startDate.split('T')[0] : '',
      endDate: batch.endDate ? batch.endDate.split('T')[0] : '',
    });
    setShowForm(true);
  }

  async function save() {
    setSaving(true);
    try {
      const body: Record<string, any> = { ...form };
      if (!body.startDate) delete body.startDate;
      if (!body.endDate) delete body.endDate;
      if (!body.courseId) delete body.courseId;
      if (!body.semesterId) delete body.semesterId;
      if (editId) {
        const res = await fetch(`${API_BASE}/batches/${editId}`, {
          method: 'PUT', credentials: 'include',
          headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error);
        toast.success('Batch updated');
      } else {
        const res = await fetch(`${API_BASE}/batches`, {
          method: 'POST', credentials: 'include',
          headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error);
        toast.success('Batch created');
      }
      setShowForm(false);
      window.location.reload();
    } catch (err: any) {
      toast.error(err.message);
    } finally { setSaving(false); }
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this batch?')) return;
    try {
      await fetchApi(`/batches/${id}`, { method: 'DELETE' });
      toast.success('Batch deleted');
      window.location.reload();
    } catch (err: any) { toast.error(err.message); }
  }

  async function handleRestore(id: string) {
    try {
      await fetchApi(`/batches/${id}/restore`, { method: 'PATCH' });
      toast.success('Batch restored');
      window.location.reload();
    } catch (err: any) { toast.error(err.message); }
  }

  function openView(b: Batch) { setViewBatch(b); setShowView(true); }

  function openAssignStudents(b: Batch) { setAssignBatch(b); setAssignStudentIds([]); setShowAssignStudents(true); }
  function openAssignTeachers(b: Batch) { setAssignBatch(b); setAssignTeacherIds([]); setShowAssignTeachers(true); }
  function openAssignSubjects(b: Batch) { setAssignBatch(b); setAssignSubjectIds([]); setShowAssignSubjects(true); }

  async function saveAssignStudents() {
    if (!assignBatch || assignStudentIds.length === 0) return;
    try {
      await fetchApi(`/batches/${assignBatch.id}/students`, { method: 'POST', body: JSON.stringify({ studentIds: assignStudentIds }) });
      toast.success('Students assigned');
      setShowAssignStudents(false);
      window.location.reload();
    } catch (err: any) { toast.error(err.message); }
  }

  async function removeStudent(batchId: string, studentId: string) {
    try {
      await fetchApi(`/batches/${batchId}/students/${studentId}`, { method: 'DELETE' });
      toast.success('Student removed');
      window.location.reload();
    } catch (err: any) { toast.error(err.message); }
  }

  async function saveAssignTeachers() {
    if (!assignBatch || assignTeacherIds.length === 0) return;
    try {
      await fetchApi(`/batches/${assignBatch.id}/teachers`, { method: 'POST', body: JSON.stringify({ teacherIds: assignTeacherIds }) });
      toast.success('Teachers assigned');
      setShowAssignTeachers(false);
      window.location.reload();
    } catch (err: any) { toast.error(err.message); }
  }

  async function removeTeacher(batchId: string, teacherId: string) {
    try {
      await fetchApi(`/batches/${batchId}/teachers/${teacherId}`, { method: 'DELETE' });
      toast.success('Teacher removed');
      window.location.reload();
    } catch (err: any) { toast.error(err.message); }
  }

  async function saveAssignSubjects() {
    if (!assignBatch || assignSubjectIds.length === 0) return;
    try {
      await fetchApi(`/batches/${assignBatch.id}/subjects`, { method: 'POST', body: JSON.stringify({ subjectIds: assignSubjectIds }) });
      toast.success('Subjects assigned');
      setShowAssignSubjects(false);
      window.location.reload();
    } catch (err: any) { toast.error(err.message); }
  }

  async function removeSubject(batchId: string, subjectId: string) {
    try {
      await fetchApi(`/batches/${batchId}/subjects/${subjectId}`, { method: 'DELETE' });
      toast.success('Subject removed');
      window.location.reload();
    } catch (err: any) { toast.error(err.message); }
  }

  async function handleExport(format: string) {
    setExporting(true);
    try {
      const params = buildQuery({ format });
      const res = await fetch(`${API_BASE}/batches/export?${params}`, { credentials: 'include' });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `batches.${format === 'excel' ? 'xlsx' : 'csv'}`;
      a.click();
      URL.revokeObjectURL(url);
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
            <span>Academic registry · Cohorts</span>
          </p>
          <h1 className="font-display text-[30px] font-medium leading-[1.1] tracking-[-0.025em] text-foreground sm:text-[34px]">
            Batch management
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => handleExport('csv')} disabled={exporting}>
            <Download className="h-4 w-4" /> CSV
          </Button>
          <Button variant="outline" onClick={() => handleExport('excel')} disabled={exporting}>
            <Download className="h-4 w-4" /> Excel
          </Button>
          <Button onClick={openCreate}><Plus className="h-4 w-4" /> Add Batch</Button>
        </div>
      </div>

      <Card>
        <CardHeader><CardTitle>Filters</CardTitle></CardHeader>
        <CardContent>
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:gap-4">
            <div className="relative w-full sm:flex-1 sm:min-w-[200px]">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search batches..." className="pl-10"
                value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
            </div>
            <div className="w-full sm:w-40">
              <Select value={filters.status} onValueChange={(v) => { setFilters({ ...filters, status: v }); setPage(1); }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((s) => (<SelectItem key={s} value={s}>{s}</SelectItem>))}
                </SelectContent>
              </Select>
            </div>
            <div className="w-full sm:w-40">
              <Select value={filters.courseId} onValueChange={(v) => { setFilters({ ...filters, courseId: v === '__NONE__' ? '' : v }); setPage(1); }}>
                <SelectTrigger><SelectValue placeholder="Course" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__NONE__">All Courses</SelectItem>
                  {courses.map((c) => (<SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>))}
                </SelectContent>
              </Select>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={filters.includeDeleted} onChange={(e) => { setFilters({ ...filters, includeDeleted: e.target.checked }); setPage(1); }} />
              Show deleted
            </label>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="cursor-pointer" onClick={() => handleSort('code')}>Code {sortBy === 'code' ? (sortOrder === 'asc' ? '↑' : '↓') : ''}</TableHead>
                <TableHead className="cursor-pointer" onClick={() => handleSort('name')}>Name {sortBy === 'name' ? (sortOrder === 'asc' ? '↑' : '↓') : ''}</TableHead>
                <TableHead>Course</TableHead>
                <TableHead>Semester</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Students</TableHead>
                <TableHead>Teachers</TableHead>
                <TableHead>Subjects</TableHead>
                <TableHead className="cursor-pointer" onClick={() => handleSort('createdAt')}>Created {sortBy === 'createdAt' ? (sortOrder === 'asc' ? '↑' : '↓') : ''}</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={10} className="text-center py-8"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></TableCell></TableRow>
              ) : batches.length === 0 ? (
                <TableRow><TableCell colSpan={10} className="text-center py-8 text-muted-foreground">No batches found</TableCell></TableRow>
              ) : batches.map((b) => (
                <TableRow key={b.id} className={b.deletedAt ? 'opacity-60' : ''}>
                  <TableCell className="font-medium">{b.code}</TableCell>
                  <TableCell>{b.name}</TableCell>
                  <TableCell>{b.course?.name || '-'}</TableCell>
                  <TableCell>{b.semester?.name || '-'}</TableCell>
                  <TableCell><Badge variant={statusBadgeVariant[b.deletedAt ? 'DELETED' : b.status] || 'default'}>{b.deletedAt ? 'DELETED' : b.status}</Badge></TableCell>
                  <TableCell>{b.students?.length || 0}</TableCell>
                  <TableCell>{b.teachers?.length || 0}</TableCell>
                  <TableCell>{b.subjects?.length || 0}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{new Date(b.createdAt).toLocaleDateString()}</TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" onClick={() => openView(b)}><Eye className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" onClick={() => openEdit(b)}><Pencil className="h-4 w-4" /></Button>
                      {b.deletedAt ? (
                        <Button variant="ghost" size="icon" onClick={() => handleRestore(b.id)}><RotateCcw className="h-4 w-4" /></Button>
                      ) : (
                        <>
                          <Button variant="ghost" size="icon" onClick={() => openAssignStudents(b)} title="Assign Students"><Users className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="icon" onClick={() => openAssignTeachers(b)} title="Assign Teachers"><GraduationCap className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="icon" onClick={() => openAssignSubjects(b)} title="Assign Subjects"><BookOpen className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDelete(b.id)}><Trash2 className="h-4 w-4" /></Button>
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-sm text-muted-foreground">
          Showing {meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1}-{Math.min(meta.page * meta.limit, meta.total)} of {meta.total}
        </div>
        <div className="flex items-center gap-2">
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
          <DialogHeader>
            <DialogTitle>{editId ? 'Edit Batch' : 'Create Batch'}</DialogTitle>
            <DialogDescription>{editId ? 'Update batch information' : 'Fill in the details to create a new batch'}</DialogDescription>
          </DialogHeader>
          <BatchFormFields form={form} setForm={setForm} courses={courses} semesters={semesters} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button onClick={save} disabled={saving}>{saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}{editId ? 'Update' : 'Create'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showView} onOpenChange={setShowView}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>Batch Details</DialogTitle></DialogHeader>
          {viewBatch && (
            <div className="grid grid-cols-1 gap-4 py-4 sm:grid-cols-2">
              <div><Label>Batch Code</Label><p className="font-medium">{viewBatch.code}</p></div>
              <div><Label>Name</Label><p className="font-medium">{viewBatch.name}</p></div>
              <div><Label>Description</Label><p>{viewBatch.description || '-'}</p></div>
              <div><Label>Course</Label><p>{viewBatch.course?.name || '-'}</p></div>
              <div><Label>Semester</Label><p>{viewBatch.semester?.name || '-'}</p></div>
              <div><Label>Status</Label><Badge variant={statusBadgeVariant[viewBatch.status] || 'default'}>{viewBatch.status}</Badge></div>
              <div><Label>Start Date</Label><p>{viewBatch.startDate ? new Date(viewBatch.startDate).toLocaleDateString() : '-'}</p></div>
              <div><Label>End Date</Label><p>{viewBatch.endDate ? new Date(viewBatch.endDate).toLocaleDateString() : '-'}</p></div>
              <div className="sm:col-span-2"><Label>Students ({viewBatch.students?.length || 0})</Label>
                <p className="text-sm text-muted-foreground">{viewBatch.students?.slice(0, 10).map((s) => `${s.student.user.firstName} ${s.student.user.lastName}`).join(', ') || 'None'}{viewBatch.students?.length > 10 ? '...' : ''}</p>
              </div>
              <div className="sm:col-span-2"><Label>Teachers ({viewBatch.teachers?.length || 0})</Label>
                <p className="text-sm text-muted-foreground">{viewBatch.teachers?.map((t) => `${t.teacher.firstName} ${t.teacher.lastName}`).join(', ') || 'None'}</p>
              </div>
              <div className="sm:col-span-2"><Label>Subjects ({viewBatch.subjects?.length || 0})</Label>
                <p className="text-sm text-muted-foreground">{viewBatch.subjects?.map((s) => s.subject.name).join(', ') || 'None'}</p>
              </div>
            </div>
          )}
          <DialogFooter><Button variant="outline" onClick={() => setShowView(false)}>Close</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showAssignStudents} onOpenChange={setShowAssignStudents}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Assign Students</DialogTitle></DialogHeader>
          {assignBatch && (
            <div className="py-4 space-y-4">
              <p className="text-sm text-muted-foreground">Batch: {assignBatch.name}</p>
              <div className="space-y-1">
                <Label>Current Students</Label>
                {assignBatch.students.length === 0 ? <p className="text-sm text-muted-foreground">None</p> : (
                  <div className="flex flex-wrap gap-2">
                    {assignBatch.students.map((bs) => (
                      <Badge key={bs.id} variant="secondary" className="gap-1">
                        {bs.student.user.firstName} {bs.student.user.lastName}
                        <button className="ml-1 hover:text-destructive" onClick={() => removeStudent(assignBatch.id, bs.student.id)}>×</button>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <Label>Add Students</Label>
                <div className="max-h-40 space-y-1 overflow-y-auto rounded-sm border border-border p-2">
                  {allStudents.filter((s: any) => !assignBatch.students.find((bs: any) => bs.student.id === s.id)).map((s: any) => (
                    <label key={s.id} className="flex items-center gap-2 text-sm cursor-pointer">
                      <input type="checkbox" checked={assignStudentIds.includes(s.id)} onChange={(e) => {
                        setAssignStudentIds(e.target.checked ? [...assignStudentIds, s.id] : assignStudentIds.filter((id) => id !== s.id));
                      }} />
                      {s.user?.firstName} {s.user?.lastName} ({s.user?.email})
                    </label>
                  ))}
                </div>
              </div>
              <Button onClick={saveAssignStudents} disabled={assignStudentIds.length === 0}>Assign Selected</Button>
            </div>
          )}
          <DialogFooter><Button variant="outline" onClick={() => setShowAssignStudents(false)}>Close</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showAssignTeachers} onOpenChange={setShowAssignTeachers}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Assign Teachers</DialogTitle></DialogHeader>
          {assignBatch && (
            <div className="py-4 space-y-4">
              <p className="text-sm text-muted-foreground">Batch: {assignBatch.name}</p>
              <div className="space-y-1">
                <Label>Current Teachers</Label>
                {assignBatch.teachers.length === 0 ? <p className="text-sm text-muted-foreground">None</p> : (
                  <div className="flex flex-wrap gap-2">
                    {assignBatch.teachers.map((bt) => (
                      <Badge key={bt.id} variant="secondary" className="gap-1">
                        {bt.teacher.firstName} {bt.teacher.lastName}
                        <button className="ml-1 hover:text-destructive" onClick={() => removeTeacher(assignBatch.id, bt.teacher.id)}>×</button>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <Label>Add Teachers</Label>
                <div className="max-h-40 space-y-1 overflow-y-auto rounded-sm border border-border p-2">
                  {allTeachers.filter((t: any) => !assignBatch.teachers.find((bt: any) => bt.teacher.id === t.id)).map((t: any) => (
                    <label key={t.id} className="flex items-center gap-2 text-sm cursor-pointer">
                      <input type="checkbox" checked={assignTeacherIds.includes(t.id)} onChange={(e) => {
                        setAssignTeacherIds(e.target.checked ? [...assignTeacherIds, t.id] : assignTeacherIds.filter((id) => id !== t.id));
                      }} />
                      {t.firstName} {t.lastName} ({t.teacherId})
                    </label>
                  ))}
                </div>
              </div>
              <Button onClick={saveAssignTeachers} disabled={assignTeacherIds.length === 0}>Assign Selected</Button>
            </div>
          )}
          <DialogFooter><Button variant="outline" onClick={() => setShowAssignTeachers(false)}>Close</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showAssignSubjects} onOpenChange={setShowAssignSubjects}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Assign Subjects</DialogTitle></DialogHeader>
          {assignBatch && (
            <div className="py-4 space-y-4">
              <p className="text-sm text-muted-foreground">Batch: {assignBatch.name}</p>
              <div className="space-y-1">
                <Label>Current Subjects</Label>
                {assignBatch.subjects.length === 0 ? <p className="text-sm text-muted-foreground">None</p> : (
                  <div className="flex flex-wrap gap-2">
                    {assignBatch.subjects.map((bs) => (
                      <Badge key={bs.id} variant="secondary" className="gap-1">
                        {bs.subject.name} ({bs.subject.code})
                        <button className="ml-1 hover:text-destructive" onClick={() => removeSubject(assignBatch.id, bs.subject.id)}>×</button>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <Label>Add Subjects</Label>
                <div className="max-h-40 space-y-1 overflow-y-auto rounded-sm border border-border p-2">
                  {allSubjects.filter((s: any) => !assignBatch.subjects.find((bs: any) => bs.subject.id === s.id)).map((s: any) => (
                    <label key={s.id} className="flex items-center gap-2 text-sm cursor-pointer">
                      <input type="checkbox" checked={assignSubjectIds.includes(s.id)} onChange={(e) => {
                        setAssignSubjectIds(e.target.checked ? [...assignSubjectIds, s.id] : assignSubjectIds.filter((id) => id !== s.id));
                      }} />
                      {s.name} ({s.code})
                    </label>
                  ))}
                </div>
              </div>
              <Button onClick={saveAssignSubjects} disabled={assignSubjectIds.length === 0}>Assign Selected</Button>
            </div>
          )}
          <DialogFooter><Button variant="outline" onClick={() => setShowAssignSubjects(false)}>Close</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
