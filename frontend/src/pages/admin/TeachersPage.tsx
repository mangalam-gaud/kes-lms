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
  Plus, Pencil, Trash2, Search, RotateCcw, Download, Eye, Loader2,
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

interface Department { id: string; name: string }
interface Subject { id: string; name: string; code: string; course?: { name: string }; semester?: { name: string } }
interface Batch { id: string; name: string; course?: { name: string } }
interface TeacherSubject { id: string; subject: Subject }
interface TeacherBatch { id: string; batch: Batch }

interface Teacher {
  id: string; teacherId: string; firstName: string; lastName: string;
  phone?: string; gender?: string; dateOfBirth?: string;
  qualification?: string; designation?: string; experience?: number;
  availability: string; status: string; createdAt: string;
  department?: Department;
  subjects: TeacherSubject[]; batches: TeacherBatch[];
  user: { id: string; email: string; username: string; lastLoginAt?: string };
  deletedAt?: string;
}

interface Meta { page: number; limit: number; total: number; totalPages: number }

const STATUS_OPTIONS = ['ALL', 'ACTIVE', 'INACTIVE', 'SUSPENDED', 'ON_LEAVE', 'DELETED'] as const;
const AVAILABILITY_OPTIONS = ['ALL', 'AVAILABLE', 'BUSY', 'ON_LEAVE', 'UNAVAILABLE'] as const;

const statusBadgeVariant: Record<string, 'success' | 'secondary' | 'destructive' | 'default' | 'warning'> = {
  ACTIVE: 'success', INACTIVE: 'secondary', SUSPENDED: 'destructive', ON_LEAVE: 'warning', DELETED: 'warning',
};

const availabilityBadgeVariant: Record<string, 'success' | 'secondary' | 'destructive' | 'default' | 'warning'> = {
  AVAILABLE: 'success', BUSY: 'destructive', ON_LEAVE: 'warning', UNAVAILABLE: 'secondary',
};

function TeacherFormFields({ form, setForm, departments, isEdit }: {
  form: Record<string, string>; setForm: (v: Record<string, string>) => void;
  departments: Department[]; isEdit: boolean;
}) {
  const update = (key: string, value: string) => setForm({ ...form, [key]: value });
  return (
    <div className="grid gap-4 py-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="teacherId">Teacher ID *</Label>
          <Input id="teacherId" value={form.teacherId || ''} onChange={(e) => update('teacherId', e.target.value)} disabled={isEdit} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="status">Status</Label>
          <Select value={form.status || 'ACTIVE'} onValueChange={(v) => update('status', v)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.filter((s) => s !== 'ALL' && s !== 'DELETED').map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="firstName">First Name *</Label>
          <Input id="firstName" value={form.firstName || ''} onChange={(e) => update('firstName', e.target.value)} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="lastName">Last Name *</Label>
          <Input id="lastName" value={form.lastName || ''} onChange={(e) => update('lastName', e.target.value)} required />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="email">Email *</Label>
          <Input id="email" type="email" value={form.email || ''} onChange={(e) => update('email', e.target.value)} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="phone">Phone</Label>
          <Input id="phone" value={form.phone || ''} onChange={(e) => update('phone', e.target.value)} />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="gender">Gender</Label>
          <Select value={form.gender || ''} onValueChange={(v) => update('gender', v === '__NONE__' ? '' : v)}>
            <SelectTrigger><SelectValue placeholder="Select gender" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="__NONE__">None</SelectItem>
              <SelectItem value="MALE">Male</SelectItem>
              <SelectItem value="FEMALE">Female</SelectItem>
              <SelectItem value="OTHER">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="dateOfBirth">Date of Birth</Label>
          <Input id="dateOfBirth" type="date" value={form.dateOfBirth || ''} onChange={(e) => update('dateOfBirth', e.target.value)} />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="qualification">Qualification</Label>
          <Input id="qualification" value={form.qualification || ''} onChange={(e) => update('qualification', e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="designation">Designation</Label>
          <Input id="designation" value={form.designation || ''} onChange={(e) => update('designation', e.target.value)} />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="experience">Experience (years)</Label>
          <Input id="experience" type="number" min={0} max={60} value={form.experience || ''} onChange={(e) => update('experience', e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="departmentId">Department</Label>
          <Select value={form.departmentId || ''} onValueChange={(v) => update('departmentId', v === '__NONE__' ? '' : v)}>
            <SelectTrigger><SelectValue placeholder="Select department" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="__NONE__">None</SelectItem>
              {departments.map((d) => (
                <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}

export default function TeachersPage() {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [meta, setMeta] = useState<Meta>({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({
    departmentId: '', status: 'ALL', availability: 'ALL', includeDeleted: false,
  });
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const [departments, setDepartments] = useState<Department[]>([]);
  const [allSubjects, setAllSubjects] = useState<Subject[]>([]);
  const [allBatches, setAllBatches] = useState<Batch[]>([]);

  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const [viewTeacher, setViewTeacher] = useState<Teacher | null>(null);
  const [showView, setShowView] = useState(false);

  const [showAssignSubjects, setShowAssignSubjects] = useState(false);
  const [showAssignBatches, setShowAssignBatches] = useState(false);
  const [assignTeacher, setAssignTeacher] = useState<Teacher | null>(null);

  const [exporting, setExporting] = useState(false);

  function buildQuery(extra: Record<string, string> = {}) {
    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('limit', String(limit));
    if (search) params.set('search', search);
    if (filters.departmentId) params.set('departmentId', filters.departmentId);
    if (filters.status !== 'ALL') params.set('status', filters.status);
    if (filters.availability !== 'ALL') params.set('availability', filters.availability);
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
    fetch(`${API_BASE}/teachers?${queryStr}`, { credentials: 'include' })
      .then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.error); setTeachers(j.data || []); if (j.meta) setMeta(j.meta); })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, [page, limit, search, filters, sortBy, sortOrder]);

  useEffect(() => {
    fetchApi('/departments?limit=100').then(setDepartments).catch(() => {});
    fetchApi('/subjects?limit=1000').then(setAllSubjects).catch(() => {});
    fetchApi('/batches?limit=1000').then(setAllBatches).catch(() => {});
  }, []);

  async function openCreate() {
    setEditId(null);
    setForm({ teacherId: '', firstName: '', lastName: '', email: '', phone: '', gender: '', dateOfBirth: '', qualification: '', designation: '', experience: '', departmentId: '', status: 'ACTIVE' });
    setShowForm(true);
  }

  async function openEdit(teacher: Teacher) {
    setEditId(teacher.id);
    setForm({
      teacherId: teacher.teacherId,
      firstName: teacher.firstName,
      lastName: teacher.lastName,
      email: teacher.user?.email || '',
      phone: teacher.phone || '',
      gender: teacher.gender || '',
      dateOfBirth: teacher.dateOfBirth ? teacher.dateOfBirth.split('T')[0] : '',
      qualification: teacher.qualification || '',
      designation: teacher.designation || '',
      experience: teacher.experience !== null && teacher.experience !== undefined ? String(teacher.experience) : '',
      departmentId: teacher.department?.id || '',
      status: teacher.status,
    });
    setShowForm(true);
  }

  async function save() {
    setSaving(true);
    try {
      const body: Record<string, any> = { ...form };
      if (body.experience) body.experience = parseInt(body.experience, 10); else body.experience = null;
      if (editId) {
        const res = await fetch(`${API_BASE}/teachers/${editId}`, {
          method: 'PUT', credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error);
        toast.success('Teacher updated');
      } else {
        const res = await fetch(`${API_BASE}/teachers`, {
          method: 'POST', credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error);
        toast.success('Teacher created');
      }
      setShowForm(false);
      window.location.reload();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this teacher?')) return;
    try {
      await fetchApi(`/teachers/${id}`, { method: 'DELETE' });
      toast.success('Teacher deleted');
      window.location.reload();
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  async function handleRestore(id: string) {
    try {
      await fetchApi(`/teachers/${id}/restore`, { method: 'PATCH' });
      toast.success('Teacher restored');
      window.location.reload();
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  function openView(t: Teacher) {
    setViewTeacher(t);
    setShowView(true);
  }

  function openAssignSubjects(t: Teacher) {
    setAssignTeacher(t);
    setShowAssignSubjects(true);
  }

  function openAssignBatches(t: Teacher) {
    setAssignTeacher(t);
    setShowAssignBatches(true);
  }

  async function assignSubject(subjectId: string) {
    if (!assignTeacher) return;
    try {
      await fetchApi(`/teachers/${assignTeacher.id}/subjects`, {
        method: 'POST', body: JSON.stringify({ subjectId }),
      });
      toast.success('Subject assigned');
      window.location.reload();
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  async function removeSubject(subjectId: string) {
    if (!assignTeacher) return;
    try {
      await fetchApi(`/teachers/${assignTeacher.id}/subjects/${subjectId}`, { method: 'DELETE' });
      toast.success('Subject removed');
      window.location.reload();
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  async function assignBatch(batchId: string) {
    if (!assignTeacher) return;
    try {
      await fetchApi(`/teachers/${assignTeacher.id}/batches`, {
        method: 'POST', body: JSON.stringify({ batchId }),
      });
      toast.success('Batch assigned');
      window.location.reload();
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  async function removeBatch(batchId: string) {
    if (!assignTeacher) return;
    try {
      await fetchApi(`/teachers/${assignTeacher.id}/batches/${batchId}`, { method: 'DELETE' });
      toast.success('Batch removed');
      window.location.reload();
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  async function handleExport(format: string) {
    setExporting(true);
    try {
      const params = buildQuery({ format });
      const res = await fetch(`${API_BASE}/teachers/export?${params}`, { credentials: 'include' });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `teachers.${format === 'excel' ? 'xlsx' : 'csv'}`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Export downloaded');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setExporting(false);
    }
  }

  function handleSort(column: string) {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('asc');
    }
  }

  const assignedSubjectIds = new Set((assignTeacher?.subjects || []).map((s) => s.subject.id));
  const assignedBatchIds = new Set((assignTeacher?.batches || []).map((b) => b.batch.id));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-foreground/15 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="editorial-kicker text-brass flex items-center gap-2">
            <span className="inline-block h-px w-5 bg-brass" aria-hidden="true" />
            <span>Academic registry · Faculty</span>
          </p>
          <h1 className="font-display text-[30px] font-medium leading-[1.1] tracking-[-0.025em] text-foreground sm:text-[34px]">
            Teacher management
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => handleExport('csv')} disabled={exporting}>
            <Download className="h-4 w-4" /> CSV
          </Button>
          <Button variant="outline" onClick={() => handleExport('excel')} disabled={exporting}>
            <Download className="h-4 w-4" /> Excel
          </Button>
          <Button onClick={openCreate}><Plus className="h-4 w-4" /> Add Teacher</Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:gap-4">
            <div className="relative w-full sm:flex-1 sm:min-w-[200px]">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search teachers..." className="pl-10"
                value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              />
            </div>
            <div className="w-full sm:w-40">
              <Select value={filters.departmentId} onValueChange={(v) => { setFilters({ ...filters, departmentId: v === '__NONE__' ? '' : v }); setPage(1); }}>
                <SelectTrigger><SelectValue placeholder="Department" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__NONE__">All Departments</SelectItem>
                  {departments.map((d) => (<SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>))}
                </SelectContent>
              </Select>
            </div>
            <div className="w-full sm:w-36">
              <Select value={filters.status} onValueChange={(v) => { setFilters({ ...filters, status: v }); setPage(1); }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((s) => (<SelectItem key={s} value={s}>{s}</SelectItem>))}
                </SelectContent>
              </Select>
            </div>
            <div className="w-full sm:w-36">
              <Select value={filters.availability} onValueChange={(v) => { setFilters({ ...filters, availability: v }); setPage(1); }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {AVAILABILITY_OPTIONS.map((a) => (<SelectItem key={a} value={a}>{a}</SelectItem>))}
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
                <TableHead className="cursor-pointer" onClick={() => handleSort('teacherId')}>Teacher ID {sortBy === 'teacherId' ? (sortOrder === 'asc' ? '↑' : '↓') : ''}</TableHead>
                <TableHead className="cursor-pointer" onClick={() => handleSort('firstName')}>Name {sortBy === 'firstName' ? (sortOrder === 'asc' ? '↑' : '↓') : ''}</TableHead>
                <TableHead>Email</TableHead>
                <TableHead className="cursor-pointer" onClick={() => handleSort('departmentId')}>Dept {sortBy === 'departmentId' ? (sortOrder === 'asc' ? '↑' : '↓') : ''}</TableHead>
                <TableHead>Designation</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Availability</TableHead>
                <TableHead>Subjects</TableHead>
                <TableHead className="cursor-pointer" onClick={() => handleSort('createdAt')}>Created {sortBy === 'createdAt' ? (sortOrder === 'asc' ? '↑' : '↓') : ''}</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={10} className="text-center py-8"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></TableCell></TableRow>
              ) : teachers.length === 0 ? (
                <TableRow><TableCell colSpan={10} className="text-center py-8 text-muted-foreground">No teachers found</TableCell></TableRow>
              ) : teachers.map((t) => (
                <TableRow key={t.id} className={t.deletedAt ? 'opacity-60' : ''}>
                  <TableCell className="font-medium">{t.teacherId}</TableCell>
                  <TableCell>{t.firstName} {t.lastName}</TableCell>
                  <TableCell>{t.user?.email}</TableCell>
                  <TableCell>{t.department?.name || '-'}</TableCell>
                  <TableCell>{t.designation || '-'}</TableCell>
                  <TableCell><Badge variant={statusBadgeVariant[t.deletedAt ? 'DELETED' : t.status] || 'default'}>{t.deletedAt ? 'DELETED' : t.status}</Badge></TableCell>
                  <TableCell><Badge variant={availabilityBadgeVariant[t.availability] || 'default'}>{t.availability}</Badge></TableCell>
                  <TableCell>{t.subjects.length}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{new Date(t.createdAt).toLocaleDateString()}</TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" onClick={() => openView(t)}><Eye className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" onClick={() => openEdit(t)}><Pencil className="h-4 w-4" /></Button>
                      {t.deletedAt ? (
                        <Button variant="ghost" size="icon" onClick={() => handleRestore(t.id)}><RotateCcw className="h-4 w-4" /></Button>
                      ) : (
                        <>
                          <Button variant="ghost" size="icon" onClick={() => openAssignSubjects(t)} title="Assign Subjects">S</Button>
                          <Button variant="ghost" size="icon" onClick={() => openAssignBatches(t)} title="Assign Batches">B</Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDelete(t.id)}><Trash2 className="h-4 w-4" /></Button>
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

      {/* Create/Edit Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editId ? 'Edit Teacher' : 'Create Teacher'}</DialogTitle>
            <DialogDescription>{editId ? 'Update teacher information' : 'Fill in the details to create a new teacher'}</DialogDescription>
          </DialogHeader>
          <TeacherFormFields form={form} setForm={setForm} departments={departments} isEdit={!!editId} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button onClick={save} disabled={saving}>{saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}{editId ? 'Update' : 'Create'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Dialog */}
      <Dialog open={showView} onOpenChange={setShowView}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>Teacher Profile</DialogTitle></DialogHeader>
          {viewTeacher && (
            <div className="grid grid-cols-1 gap-4 py-4 sm:grid-cols-2">
              <div><Label>Teacher ID</Label><p className="font-medium">{viewTeacher.teacherId}</p></div>
              <div><Label>Name</Label><p className="font-medium">{viewTeacher.firstName} {viewTeacher.lastName}</p></div>
              <div><Label>Email</Label><p className="break-all">{viewTeacher.user?.email}</p></div>
              <div><Label>Phone</Label><p>{viewTeacher.phone || '-'}</p></div>
              <div><Label>Gender</Label><p>{viewTeacher.gender || '-'}</p></div>
              <div><Label>Date of Birth</Label><p>{viewTeacher.dateOfBirth ? new Date(viewTeacher.dateOfBirth).toLocaleDateString() : '-'}</p></div>
              <div><Label>Qualification</Label><p>{viewTeacher.qualification || '-'}</p></div>
              <div><Label>Designation</Label><p>{viewTeacher.designation || '-'}</p></div>
              <div><Label>Experience</Label><p>{viewTeacher.experience !== null && viewTeacher.experience !== undefined ? `${viewTeacher.experience} years` : '-'}</p></div>
              <div><Label>Department</Label><p>{viewTeacher.department?.name || '-'}</p></div>
              <div><Label>Status</Label><Badge variant={statusBadgeVariant[viewTeacher.status] || 'default'}>{viewTeacher.status}</Badge></div>
              <div><Label>Availability</Label><Badge variant={availabilityBadgeVariant[viewTeacher.availability] || 'default'}>{viewTeacher.availability}</Badge></div>
              <div className="sm:col-span-2">
                <Label>Assigned Subjects</Label>
                <p>{viewTeacher.subjects.length > 0 ? viewTeacher.subjects.map((s) => s.subject.name).join(', ') : 'None'}</p>
              </div>
              <div className="sm:col-span-2">
                <Label>Assigned Batches</Label>
                <p>{viewTeacher.batches.length > 0 ? viewTeacher.batches.map((b) => b.batch.name).join(', ') : 'None'}</p>
              </div>
            </div>
          )}
          <DialogFooter><Button variant="outline" onClick={() => setShowView(false)}>Close</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Assign Subjects Dialog */}
      <Dialog open={showAssignSubjects} onOpenChange={setShowAssignSubjects}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Assign Subjects</DialogTitle></DialogHeader>
          {assignTeacher && (
            <div className="py-4 space-y-4">
              <p className="text-sm text-muted-foreground">Teacher: {assignTeacher.firstName} {assignTeacher.lastName}</p>
              <div className="space-y-1">
                <Label>Current Subjects</Label>
                {assignTeacher.subjects.length === 0 ? <p className="text-sm text-muted-foreground">No subjects assigned</p> : (
                  <div className="flex flex-wrap gap-2">
                    {assignTeacher.subjects.map((ts) => (
                      <Badge key={ts.id} variant="secondary" className="gap-1">
                        {ts.subject.name}
                        <button className="ml-1 hover:text-destructive" onClick={() => removeSubject(ts.subject.id)}>×</button>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <Label>Add Subject</Label>
                <Select onValueChange={(v) => { if (v) assignSubject(v); }}>
                  <SelectTrigger><SelectValue placeholder="Select subject" /></SelectTrigger>
                  <SelectContent>
                    {allSubjects.filter((s) => !assignedSubjectIds.has(s.id)).map((s) => (
                      <SelectItem key={s.id} value={s.id}>{s.name} ({s.code}){s.course ? ` - ${s.course.name}` : ''}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
          <DialogFooter><Button variant="outline" onClick={() => setShowAssignSubjects(false)}>Close</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Assign Batches Dialog */}
      <Dialog open={showAssignBatches} onOpenChange={setShowAssignBatches}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Assign Batches</DialogTitle></DialogHeader>
          {assignTeacher && (
            <div className="py-4 space-y-4">
              <p className="text-sm text-muted-foreground">Teacher: {assignTeacher.firstName} {assignTeacher.lastName}</p>
              <div className="space-y-1">
                <Label>Current Batches</Label>
                {assignTeacher.batches.length === 0 ? <p className="text-sm text-muted-foreground">No batches assigned</p> : (
                  <div className="flex flex-wrap gap-2">
                    {assignTeacher.batches.map((tb) => (
                      <Badge key={tb.id} variant="secondary" className="gap-1">
                        {tb.batch.name}
                        <button className="ml-1 hover:text-destructive" onClick={() => removeBatch(tb.batch.id)}>×</button>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <Label>Add Batch</Label>
                <Select onValueChange={(v) => { if (v) assignBatch(v); }}>
                  <SelectTrigger><SelectValue placeholder="Select batch" /></SelectTrigger>
                  <SelectContent>
                    {allBatches.filter((b) => !assignedBatchIds.has(b.id)).map((b) => (
                      <SelectItem key={b.id} value={b.id}>{b.name}{b.course ? ` (${b.course.name})` : ''}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
          <DialogFooter><Button variant="outline" onClick={() => setShowAssignBatches(false)}>Close</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
