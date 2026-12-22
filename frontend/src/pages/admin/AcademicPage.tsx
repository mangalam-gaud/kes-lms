import { useState, useEffect, useCallback } from 'react';
import { Plus, Pencil, Trash2, Search, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Badge } from '../../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/card';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '../../components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '../../components/ui/select';
import { Textarea } from '../../components/ui/textarea';
import {
  Table, TableHeader, TableBody, TableHead, TableRow, TableCell,
} from '../../components/ui/table';

interface Department {
  id: string;
  name: string;
  code: string;
  description?: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

interface AcademicYear {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  departmentId?: string;
  department?: { id: string; name: string };
  status: string;
  createdAt: string;
  updatedAt: string;
}

interface Semester {
  id: string;
  name: string;
  number: number;
  academicYearId?: string;
  academicYear?: { id: string; name: string };
  startDate?: string;
  endDate?: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

interface Course {
  id: string;
  name: string;
  code: string;
  departmentId?: string;
  department?: { id: string; name: string };
  semesterId?: string;
  semester?: { id: string; name: string };
  duration?: number;
  description?: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

interface Subject {
  id: string;
  name: string;
  code: string;
  courseId?: string;
  course?: { id: string; name: string };
  semesterId?: string;
  semester?: { id: string; name: string };
  credits?: number;
  description?: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

interface Chapter {
  id: string;
  subjectId: string;
  subject?: { id: string; name: string };
  name: string;
  description?: string;
  orderNumber: number;
  createdAt: string;
  updatedAt: string;
}

interface Topic {
  id: string;
  chapterId: string;
  chapter?: { id: string; name: string };
  name: string;
  description?: string;
  orderNumber: number;
  createdAt: string;
  updatedAt: string;
}

interface LearningOutcome {
  id: string;
  topicId: string;
  topic?: { id: string; name: string };
  description: string;
  createdAt: string;
  updatedAt: string;
}

interface MetaData {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

const API_PREFIX = import.meta.env.VITE_API_BASE_URL || '/api/v1';

async function fetchApi<T = unknown>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_PREFIX}${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Request failed');
  return json.data as T;
}

interface ListResult<T> {
  data: T[];
  meta?: MetaData;
}

async function fetchList<T = unknown>(path: string, params?: Record<string, string>): Promise<ListResult<T>> {
  const qs = params ? '?' + new URLSearchParams(params).toString() : '';
  const res = await fetch(`${API_PREFIX}${path}${qs}`, { credentials: 'include' });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Request failed');
  return { data: json.data as T[], meta: json.meta as MetaData | undefined };
}

function formatDate(dateStr?: string | null): string {
  if (!dateStr) return '-';
  try {
    return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(dateStr));
  } catch {
    return dateStr;
  }
}

function toDateInputValue(dateStr?: string | null): string {
  if (!dateStr) return '';
  try {
    return new Date(dateStr).toISOString().split('T')[0];
  } catch {
    return '';
  }
}

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmText?: string;
  loading?: boolean;
  variant?: 'destructive' | 'default';
}

function ConfirmDialog({ open, onClose, onConfirm, title, description, confirmText = 'Delete', loading, variant = 'destructive' }: ConfirmDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={loading}>Cancel</Button>
          <Button variant={variant} onClick={onConfirm} disabled={loading}>
            {loading ? 'Processing...' : confirmText}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function StatusBadge({ status }: { status: string }) {
  const variantMap: Record<string, 'success' | 'warning' | 'secondary' | 'destructive'> = {
    ACTIVE: 'success',
    UPCOMING: 'warning',
    COMPLETED: 'secondary',
    INACTIVE: 'warning',
    DELETED: 'destructive',
  };
  return <Badge variant={variantMap[status] || 'secondary'}>{status}</Badge>;
}

interface PaginationProps {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
}

function PaginationControls({ page, limit, total, totalPages, onPageChange, onLimitChange }: PaginationProps) {
  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4">
      <div className="text-sm text-muted-foreground">
        {total > 0 ? `Showing ${Math.min((page - 1) * limit + 1, total)}-${Math.min(page * limit, total)} of ${total}` : 'No records'}
      </div>
      <div className="flex items-center gap-2">
        <Select value={String(limit)} onValueChange={(v) => { onLimitChange(Number(v)); onPageChange(1); }}>
          <SelectTrigger className="w-20">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="20">20</SelectItem>
            <SelectItem value="50">50</SelectItem>
            <SelectItem value="100">100</SelectItem>
          </SelectContent>
        </Select>
        <div className="flex gap-1">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

function DepartmentsSection() {
  const [data, setData] = useState<Department[]>([]);
  const [meta, setMeta] = useState<MetaData>({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Department | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingItem, setDeletingItem] = useState<Department | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [restoringItem, setRestoringItem] = useState<Department | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({ name: '', code: '', description: '', status: 'ACTIVE' });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { page: String(page), limit: String(limit) };
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      const res = await fetchList<Department>('/departments', params);
      setData(res.data);
      if (res.meta) setMeta(res.meta);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to fetch');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, page, limit]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSearchChange = (value: string) => { setSearch(value); setPage(1); };

  const openAddDialog = () => {
    setEditingItem(null);
    setForm({ name: '', code: '', description: '', status: 'ACTIVE' });
    setDialogOpen(true);
  };

  const openEditDialog = (item: Department) => {
    setEditingItem(item);
    setForm({ name: item.name, code: item.code, description: item.description || '', status: item.status });
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (!form.name?.trim()) { toast.error('Name is required'); return; }
    if (!form.code?.trim()) { toast.error('Code is required'); return; }
    if (form.code.length > 20) { toast.error('Code max 20 characters'); return; }
    if ((form.description?.length || 0) > 500) { toast.error('Description max 500 characters'); return; }
    setSaving(true);
    try {
      const body = { name: form.name.trim(), code: form.code.trim().toUpperCase(), description: form.description?.trim() || undefined, status: form.status };
      if (editingItem) {
        await fetchApi(`/departments/${editingItem.id}`, { method: 'PUT', body: JSON.stringify(body) });
        toast.success('Department updated');
      } else {
        await fetchApi('/departments', { method: 'POST', body: JSON.stringify(body) });
        toast.success('Department created');
      }
      setDialogOpen(false);
      fetchData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingItem) return;
    setDeleting(true);
    try {
      await fetchApi(`/departments/${deletingItem.id}`, { method: 'DELETE' });
      toast.success('Department deleted');
      setDeletingItem(null);
      fetchData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete');
    } finally {
      setDeleting(false);
    }
  };

  const handleRestore = async () => {
    if (!restoringItem) return;
    setRestoring(true);
    try {
      await fetchApi(`/departments/${restoringItem.id}/restore`, { method: 'PATCH' });
      toast.success('Department restored');
      setRestoringItem(null);
      fetchData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to restore');
    } finally {
      setRestoring(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <CardTitle>Departments</CardTitle>
            <CardDescription>Manage academic departments</CardDescription>
          </div>
          <Button onClick={openAddDialog}>
            <Plus className="h-4 w-4 mr-2" /> Add Department
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-4">
          <div className="relative w-full sm:flex-1 sm:max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search..." value={search} onChange={(e) => handleSearchChange(e.target.value)} className="pl-8" />
          </div>
          <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v === '__NONE__' ? '' : v); setPage(1); }}>
            <SelectTrigger className="w-full sm:w-36">
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__NONE__">All Status</SelectItem>
              <SelectItem value="ACTIVE">Active</SelectItem>
              <SelectItem value="INACTIVE">Inactive</SelectItem>
              <SelectItem value="DELETED">Deleted</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="rounded-sm border border-border overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Code</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-32">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">Loading...</TableCell>
                </TableRow>
              ) : data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">No departments found</TableCell>
                </TableRow>
              ) : data.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.name}</TableCell>
                  <TableCell>{item.code}</TableCell>
                  <TableCell className="max-w-xs truncate">{item.description || '-'}</TableCell>
                  <TableCell><StatusBadge status={item.deletedAt ? 'DELETED' : item.status} /></TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      {!item.deletedAt ? (
                        <>
                          <Button variant="ghost" size="icon" onClick={() => openEditDialog(item)} title="Edit">
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => setDeletingItem(item)} title="Delete">
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </>
                      ) : (
                        <Button variant="ghost" size="sm" onClick={() => setRestoringItem(item)} title="Restore">
                          <RotateCcw className="h-4 w-4 mr-1" /> Restore
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <PaginationControls page={meta.page} limit={meta.limit} total={meta.total} totalPages={meta.totalPages} onPageChange={setPage} onLimitChange={setLimit} />
      </CardContent>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingItem ? 'Edit Department' : 'Add Department'}</DialogTitle>
            <DialogDescription>{editingItem ? 'Update department details' : 'Create a new academic department'}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="dept-name">Name <span className="text-destructive">*</span></Label>
              <Input id="dept-name" value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Department name" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="dept-code">Code <span className="text-destructive">*</span></Label>
              <Input id="dept-code" value={form.code} onChange={(e) => setForm(f => ({ ...f, code: e.target.value }))} placeholder="e.g. COMP" maxLength={20} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="dept-desc">Description</Label>
              <Textarea id="dept-desc" value={form.description} onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Optional description" maxLength={500} />
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm(f => ({ ...f, status: v }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVE">Active</SelectItem>
                  <SelectItem value="INACTIVE">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={!!deletingItem} onClose={() => setDeletingItem(null)} onConfirm={handleDelete} title="Delete Department" description={`Are you sure you want to delete "${deletingItem?.name}"? This action can be undone via restore.`} loading={deleting} />
      <ConfirmDialog open={!!restoringItem} onClose={() => setRestoringItem(null)} onConfirm={handleRestore} title="Restore Department" description={`Restore "${restoringItem?.name}"?`} confirmText="Restore" loading={restoring} variant="default" />
    </Card>
  );
}

function AcademicYearsSection() {
  const [data, setData] = useState<AcademicYear[]>([]);
  const [meta, setMeta] = useState<MetaData>({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<AcademicYear | null>(null);
  const [saving, setSaving] = useState(false);
  const [departments, setDepartments] = useState<{ id: string; name: string }[]>([]);
  const [form, setForm] = useState<Record<string, string>>({ name: '', startDate: '', endDate: '', departmentId: '' });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { page: String(page), limit: String(limit) };
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      const res = await fetchList<AcademicYear>('/academic-years', params);
      setData(res.data);
      if (res.meta) setMeta(res.meta);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to fetch');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, page, limit]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const fetchDepartments = async () => {
    try {
      const depts = await fetchApi<{ id: string; name: string }[]>('/departments?limit=500');
      setDepartments(Array.isArray(depts) ? depts : []);
    } catch {
      setDepartments([]);
    }
  };

  const handleSearchChange = (value: string) => { setSearch(value); setPage(1); };

  const openAddDialog = async () => {
    setEditingItem(null);
    setForm({ name: '', startDate: '', endDate: '', departmentId: '' });
    await fetchDepartments();
    setDialogOpen(true);
  };

  const openEditDialog = async (item: AcademicYear) => {
    setEditingItem(item);
    setForm({ name: item.name, startDate: toDateInputValue(item.startDate), endDate: toDateInputValue(item.endDate), departmentId: item.departmentId || '' });
    await fetchDepartments();
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (!form.name?.trim()) { toast.error('Name is required'); return; }
    if (!form.startDate) { toast.error('Start date is required'); return; }
    if (!form.endDate) { toast.error('End date is required'); return; }
    setSaving(true);
    try {
      const body: Record<string, unknown> = { name: form.name.trim(), startDate: form.startDate, endDate: form.endDate };
      if (form.departmentId) body.departmentId = form.departmentId;
      if (editingItem) {
        await fetchApi(`/academic-years/${editingItem.id}`, { method: 'PUT', body: JSON.stringify(body) });
        toast.success('Academic year updated');
      } else {
        await fetchApi('/academic-years', { method: 'POST', body: JSON.stringify(body) });
        toast.success('Academic year created');
      }
      setDialogOpen(false);
      fetchData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleActivate = async (id: string) => {
    try {
      await fetchApi(`/academic-years/${id}/activate`, { method: 'PATCH' });
      toast.success('Academic year activated');
      fetchData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to activate');
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <CardTitle>Academic Years</CardTitle>
            <CardDescription>Manage academic years</CardDescription>
          </div>
          <Button onClick={openAddDialog}>
            <Plus className="h-4 w-4 mr-2" /> Add Academic Year
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-4">
          <div className="relative w-full sm:flex-1 sm:max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search..." value={search} onChange={(e) => handleSearchChange(e.target.value)} className="pl-8" />
          </div>
          <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v === '__NONE__' ? '' : v); setPage(1); }}>
            <SelectTrigger className="w-full sm:w-36">
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__NONE__">All Status</SelectItem>
              <SelectItem value="ACTIVE">Active</SelectItem>
              <SelectItem value="UPCOMING">Upcoming</SelectItem>
              <SelectItem value="COMPLETED">Completed</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="rounded-sm border border-border overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Start Date</TableHead>
                <TableHead>End Date</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-40">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">Loading...</TableCell>
                </TableRow>
              ) : data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">No academic years found</TableCell>
                </TableRow>
              ) : data.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.name}</TableCell>
                  <TableCell>{formatDate(item.startDate)}</TableCell>
                  <TableCell>{formatDate(item.endDate)}</TableCell>
                  <TableCell>{item.department?.name || '-'}</TableCell>
                  <TableCell><StatusBadge status={item.status} /></TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon" onClick={() => openEditDialog(item)} title="Edit">
                        <Pencil className="h-4 w-4" />
                      </Button>
                      {item.status !== 'ACTIVE' && (
                        <Button variant="outline" size="sm" onClick={() => handleActivate(item.id)}>
                          Activate
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <PaginationControls page={meta.page} limit={meta.limit} total={meta.total} totalPages={meta.totalPages} onPageChange={setPage} onLimitChange={setLimit} />
      </CardContent>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingItem ? 'Edit Academic Year' : 'Add Academic Year'}</DialogTitle>
            <DialogDescription>{editingItem ? 'Update academic year details' : 'Create a new academic year'}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="ay-name">Name <span className="text-destructive">*</span></Label>
              <Input id="ay-name" value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Academic Year 2026-27" />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="ay-start">Start Date <span className="text-destructive">*</span></Label>
                <Input id="ay-start" type="date" value={form.startDate} onChange={(e) => setForm(f => ({ ...f, startDate: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ay-end">End Date <span className="text-destructive">*</span></Label>
                <Input id="ay-end" type="date" value={form.endDate} onChange={(e) => setForm(f => ({ ...f, endDate: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Department</Label>
              <Select value={form.departmentId} onValueChange={(v) => setForm(f => ({ ...f, departmentId: v === '__NONE__' ? '' : v }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Select department (optional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__NONE__">None</SelectItem>
                  {departments.map((d) => (
                    <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function SemestersSection() {
  const [data, setData] = useState<Semester[]>([]);
  const [meta, setMeta] = useState<MetaData>({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Semester | null>(null);
  const [saving, setSaving] = useState(false);
  const [academicYears, setAcademicYears] = useState<{ id: string; name: string }[]>([]);
  const [form, setForm] = useState<Record<string, string>>({ name: '', number: '', academicYearId: '', startDate: '', endDate: '' });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { page: String(page), limit: String(limit) };
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      const res = await fetchList<Semester>('/semesters', params);
      setData(res.data);
      if (res.meta) setMeta(res.meta);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to fetch');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, page, limit]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const fetchAcademicYears = async () => {
    try {
      const yrs = await fetchApi<{ id: string; name: string }[]>('/academic-years?limit=500');
      setAcademicYears(Array.isArray(yrs) ? yrs : []);
    } catch {
      setAcademicYears([]);
    }
  };

  const handleSearchChange = (value: string) => { setSearch(value); setPage(1); };

  const openAddDialog = async () => {
    setEditingItem(null);
    setForm({ name: '', number: '', academicYearId: '', startDate: '', endDate: '' });
    await fetchAcademicYears();
    setDialogOpen(true);
  };

  const openEditDialog = async (item: Semester) => {
    setEditingItem(item);
    setForm({ name: item.name, number: String(item.number), academicYearId: item.academicYearId || '', startDate: toDateInputValue(item.startDate), endDate: toDateInputValue(item.endDate) });
    await fetchAcademicYears();
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (!form.name?.trim()) { toast.error('Name is required'); return; }
    if (!form.number || Number(form.number) < 1) { toast.error('Number is required and must be at least 1'); return; }
    setSaving(true);
    try {
      const body: Record<string, unknown> = { name: form.name.trim(), number: Number(form.number) };
      if (form.academicYearId) body.academicYearId = form.academicYearId;
      if (form.startDate) body.startDate = form.startDate;
      if (form.endDate) body.endDate = form.endDate;
      if (editingItem) {
        await fetchApi(`/semesters/${editingItem.id}`, { method: 'PUT', body: JSON.stringify(body) });
        toast.success('Semester updated');
      } else {
        await fetchApi('/semesters', { method: 'POST', body: JSON.stringify(body) });
        toast.success('Semester created');
      }
      setDialogOpen(false);
      fetchData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleActivate = async (id: string) => {
    try {
      await fetchApi(`/semesters/${id}/activate`, { method: 'PATCH' });
      toast.success('Semester activated');
      fetchData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to activate');
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <CardTitle>Semesters</CardTitle>
            <CardDescription>Manage semesters</CardDescription>
          </div>
          <Button onClick={openAddDialog}>
            <Plus className="h-4 w-4 mr-2" /> Add Semester
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-4">
          <div className="relative w-full sm:flex-1 sm:max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search..." value={search} onChange={(e) => handleSearchChange(e.target.value)} className="pl-8" />
          </div>
          <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v === '__NONE__' ? '' : v); setPage(1); }}>
            <SelectTrigger className="w-full sm:w-36">
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__NONE__">All Status</SelectItem>
              <SelectItem value="ACTIVE">Active</SelectItem>
              <SelectItem value="UPCOMING">Upcoming</SelectItem>
              <SelectItem value="COMPLETED">Completed</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="rounded-sm border border-border overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Number</TableHead>
                <TableHead>Academic Year</TableHead>
                <TableHead>Start Date</TableHead>
                <TableHead>End Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-40">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">Loading...</TableCell>
                </TableRow>
              ) : data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">No semesters found</TableCell>
                </TableRow>
              ) : data.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.name}</TableCell>
                  <TableCell>{item.number}</TableCell>
                  <TableCell>{item.academicYear?.name || '-'}</TableCell>
                  <TableCell>{formatDate(item.startDate)}</TableCell>
                  <TableCell>{formatDate(item.endDate)}</TableCell>
                  <TableCell><StatusBadge status={item.status} /></TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon" onClick={() => openEditDialog(item)} title="Edit">
                        <Pencil className="h-4 w-4" />
                      </Button>
                      {item.status !== 'ACTIVE' && (
                        <Button variant="outline" size="sm" onClick={() => handleActivate(item.id)}>
                          Activate
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <PaginationControls page={meta.page} limit={meta.limit} total={meta.total} totalPages={meta.totalPages} onPageChange={setPage} onLimitChange={setLimit} />
      </CardContent>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingItem ? 'Edit Semester' : 'Add Semester'}</DialogTitle>
            <DialogDescription>{editingItem ? 'Update semester details' : 'Create a new semester'}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="sem-name">Name <span className="text-destructive">*</span></Label>
              <Input id="sem-name" value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Semester 1" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sem-number">Number <span className="text-destructive">*</span></Label>
              <Input id="sem-number" type="number" min={1} value={form.number} onChange={(e) => setForm(f => ({ ...f, number: e.target.value }))} placeholder="e.g. 1" />
            </div>
            <div className="space-y-2">
              <Label>Academic Year</Label>
              <Select value={form.academicYearId} onValueChange={(v) => setForm(f => ({ ...f, academicYearId: v === '__NONE__' ? '' : v }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Select academic year (optional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__NONE__">None</SelectItem>
                  {academicYears.map((y) => (
                    <SelectItem key={y.id} value={y.id}>{y.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="sem-start">Start Date</Label>
                <Input id="sem-start" type="date" value={form.startDate} onChange={(e) => setForm(f => ({ ...f, startDate: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sem-end">End Date</Label>
                <Input id="sem-end" type="date" value={form.endDate} onChange={(e) => setForm(f => ({ ...f, endDate: e.target.value }))} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function CoursesSection() {
  const [data, setData] = useState<Course[]>([]);
  const [meta, setMeta] = useState<MetaData>({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Course | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingItem, setDeletingItem] = useState<Course | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [restoringItem, setRestoringItem] = useState<Course | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [departments, setDepartments] = useState<{ id: string; name: string }[]>([]);
  const [semesters, setSemesters] = useState<{ id: string; name: string }[]>([]);
  const [form, setForm] = useState<Record<string, string>>({ name: '', code: '', departmentId: '', semesterId: '', duration: '', description: '', status: 'ACTIVE' });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { page: String(page), limit: String(limit) };
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      const res = await fetchList<Course>('/courses', params);
      setData(res.data);
      if (res.meta) setMeta(res.meta);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to fetch');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, page, limit]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const fetchOptions = async () => {
    try {
      const [depts, sems] = await Promise.all([
        fetchApi<{ id: string; name: string }[]>('/departments?limit=500'),
        fetchApi<{ id: string; name: string }[]>('/semesters?limit=500'),
      ]);
      setDepartments(Array.isArray(depts) ? depts : []);
      setSemesters(Array.isArray(sems) ? sems : []);
    } catch {
      setDepartments([]);
      setSemesters([]);
    }
  };

  const handleSearchChange = (value: string) => { setSearch(value); setPage(1); };

  const openAddDialog = async () => {
    setEditingItem(null);
    setForm({ name: '', code: '', departmentId: '', semesterId: '', duration: '', description: '', status: 'ACTIVE' });
    await fetchOptions();
    setDialogOpen(true);
  };

  const openEditDialog = async (item: Course) => {
    setEditingItem(item);
    setForm({ name: item.name, code: item.code, departmentId: item.departmentId || '', semesterId: item.semesterId || '', duration: String(item.duration || ''), description: item.description || '', status: item.status });
    await fetchOptions();
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (!form.name?.trim()) { toast.error('Name is required'); return; }
    if (!form.code?.trim()) { toast.error('Code is required'); return; }
    if (form.duration && Number(form.duration) < 1) { toast.error('Duration must be at least 1'); return; }
    setSaving(true);
    try {
      const body: Record<string, unknown> = { name: form.name.trim(), code: form.code.trim().toUpperCase(), status: form.status };
      if (form.departmentId) body.departmentId = form.departmentId;
      if (form.semesterId) body.semesterId = form.semesterId;
      if (form.duration) body.duration = Number(form.duration);
      if (form.description?.trim()) body.description = form.description.trim();
      if (editingItem) {
        await fetchApi(`/courses/${editingItem.id}`, { method: 'PUT', body: JSON.stringify(body) });
        toast.success('Course updated');
      } else {
        await fetchApi('/courses', { method: 'POST', body: JSON.stringify(body) });
        toast.success('Course created');
      }
      setDialogOpen(false);
      fetchData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingItem) return;
    setDeleting(true);
    try {
      await fetchApi(`/courses/${deletingItem.id}`, { method: 'DELETE' });
      toast.success('Course deleted');
      setDeletingItem(null);
      fetchData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete');
    } finally {
      setDeleting(false);
    }
  };

  const handleRestore = async () => {
    if (!restoringItem) return;
    setRestoring(true);
    try {
      await fetchApi(`/courses/${restoringItem.id}/restore`, { method: 'PATCH' });
      toast.success('Course restored');
      setRestoringItem(null);
      fetchData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to restore');
    } finally {
      setRestoring(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <CardTitle>Courses</CardTitle>
            <CardDescription>Manage courses</CardDescription>
          </div>
          <Button onClick={openAddDialog}>
            <Plus className="h-4 w-4 mr-2" /> Add Course
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-4">
          <div className="relative w-full sm:flex-1 sm:max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search..." value={search} onChange={(e) => handleSearchChange(e.target.value)} className="pl-8" />
          </div>
          <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v === '__NONE__' ? '' : v); setPage(1); }}>
            <SelectTrigger className="w-full sm:w-36">
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__NONE__">All Status</SelectItem>
              <SelectItem value="ACTIVE">Active</SelectItem>
              <SelectItem value="INACTIVE">Inactive</SelectItem>
              <SelectItem value="DELETED">Deleted</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="rounded-sm border border-border overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Code</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Semester</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-32">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">Loading...</TableCell>
                </TableRow>
              ) : data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">No courses found</TableCell>
                </TableRow>
              ) : data.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.name}</TableCell>
                  <TableCell>{item.code}</TableCell>
                  <TableCell>{item.department?.name || '-'}</TableCell>
                  <TableCell>{item.semester?.name || '-'}</TableCell>
                  <TableCell>{item.duration ? `${item.duration} months` : '-'}</TableCell>
                  <TableCell><StatusBadge status={item.deletedAt ? 'DELETED' : item.status} /></TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      {!item.deletedAt ? (
                        <>
                          <Button variant="ghost" size="icon" onClick={() => openEditDialog(item)} title="Edit">
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => setDeletingItem(item)} title="Delete">
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </>
                      ) : (
                        <Button variant="ghost" size="sm" onClick={() => setRestoringItem(item)} title="Restore">
                          <RotateCcw className="h-4 w-4 mr-1" /> Restore
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <PaginationControls page={meta.page} limit={meta.limit} total={meta.total} totalPages={meta.totalPages} onPageChange={setPage} onLimitChange={setLimit} />
      </CardContent>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingItem ? 'Edit Course' : 'Add Course'}</DialogTitle>
            <DialogDescription>{editingItem ? 'Update course details' : 'Create a new course'}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="course-name">Name <span className="text-destructive">*</span></Label>
                <Input id="course-name" value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Course name" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="course-code">Code <span className="text-destructive">*</span></Label>
                <Input id="course-code" value={form.code} onChange={(e) => setForm(f => ({ ...f, code: e.target.value }))} placeholder="e.g. BSC-CS" />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Department</Label>
                <Select value={form.departmentId} onValueChange={(v) => setForm(f => ({ ...f, departmentId: v === '__NONE__' ? '' : v }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select department" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__NONE__">None</SelectItem>
                    {departments.map((d) => (
                      <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Semester</Label>
                <Select value={form.semesterId} onValueChange={(v) => setForm(f => ({ ...f, semesterId: v === '__NONE__' ? '' : v }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select semester" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__NONE__">None</SelectItem>
                    {semesters.map((s) => (
                      <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="course-duration">Duration (months)</Label>
                <Input id="course-duration" type="number" min={1} value={form.duration} onChange={(e) => setForm(f => ({ ...f, duration: e.target.value }))} placeholder="e.g. 36" />
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={form.status} onValueChange={(v) => setForm(f => ({ ...f, status: v }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ACTIVE">Active</SelectItem>
                    <SelectItem value="INACTIVE">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="course-desc">Description</Label>
              <Textarea id="course-desc" value={form.description} onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Optional description" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={!!deletingItem} onClose={() => setDeletingItem(null)} onConfirm={handleDelete} title="Delete Course" description={`Are you sure you want to delete "${deletingItem?.name}"? This can be undone.`} loading={deleting} />
      <ConfirmDialog open={!!restoringItem} onClose={() => setRestoringItem(null)} onConfirm={handleRestore} title="Restore Course" description={`Restore "${restoringItem?.name}"?`} confirmText="Restore" loading={restoring} variant="default" />
    </Card>
  );
}

function SubjectsSection() {
  const [data, setData] = useState<Subject[]>([]);
  const [meta, setMeta] = useState<MetaData>({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Subject | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingItem, setDeletingItem] = useState<Subject | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [restoringItem, setRestoringItem] = useState<Subject | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [courses, setCourses] = useState<{ id: string; name: string }[]>([]);
  const [semesters, setSemesters] = useState<{ id: string; name: string }[]>([]);
  const [form, setForm] = useState<Record<string, string>>({ name: '', code: '', courseId: '', semesterId: '', credits: '', description: '', status: 'ACTIVE' });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { page: String(page), limit: String(limit) };
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      const res = await fetchList<Subject>('/subjects', params);
      setData(res.data);
      if (res.meta) setMeta(res.meta);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to fetch');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, page, limit]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const fetchOptions = async () => {
    try {
      const [cs, sems] = await Promise.all([
        fetchApi<{ id: string; name: string }[]>('/courses?limit=500'),
        fetchApi<{ id: string; name: string }[]>('/semesters?limit=500'),
      ]);
      setCourses(Array.isArray(cs) ? cs : []);
      setSemesters(Array.isArray(sems) ? sems : []);
    } catch {
      setCourses([]);
      setSemesters([]);
    }
  };

  const handleSearchChange = (value: string) => { setSearch(value); setPage(1); };

  const openAddDialog = async () => {
    setEditingItem(null);
    setForm({ name: '', code: '', courseId: '', semesterId: '', credits: '', description: '', status: 'ACTIVE' });
    await fetchOptions();
    setDialogOpen(true);
  };

  const openEditDialog = async (item: Subject) => {
    setEditingItem(item);
    setForm({ name: item.name, code: item.code, courseId: item.courseId || '', semesterId: item.semesterId || '', credits: String(item.credits || ''), description: item.description || '', status: item.status });
    await fetchOptions();
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (!form.name?.trim()) { toast.error('Name is required'); return; }
    if (!form.code?.trim()) { toast.error('Code is required'); return; }
    if (form.credits && (Number(form.credits) < 1 || Number(form.credits) > 20)) { toast.error('Credits must be between 1 and 20'); return; }
    setSaving(true);
    try {
      const body: Record<string, unknown> = { name: form.name.trim(), code: form.code.trim().toUpperCase(), status: form.status };
      if (form.courseId) body.courseId = form.courseId;
      if (form.semesterId) body.semesterId = form.semesterId;
      if (form.credits) body.credits = Number(form.credits);
      if (form.description?.trim()) body.description = form.description.trim();
      if (editingItem) {
        await fetchApi(`/subjects/${editingItem.id}`, { method: 'PUT', body: JSON.stringify(body) });
        toast.success('Subject updated');
      } else {
        await fetchApi('/subjects', { method: 'POST', body: JSON.stringify(body) });
        toast.success('Subject created');
      }
      setDialogOpen(false);
      fetchData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingItem) return;
    setDeleting(true);
    try {
      await fetchApi(`/subjects/${deletingItem.id}`, { method: 'DELETE' });
      toast.success('Subject deleted');
      setDeletingItem(null);
      fetchData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete');
    } finally {
      setDeleting(false);
    }
  };

  const handleRestore = async () => {
    if (!restoringItem) return;
    setRestoring(true);
    try {
      await fetchApi(`/subjects/${restoringItem.id}/restore`, { method: 'PATCH' });
      toast.success('Subject restored');
      setRestoringItem(null);
      fetchData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to restore');
    } finally {
      setRestoring(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <CardTitle>Subjects</CardTitle>
            <CardDescription>Manage subjects</CardDescription>
          </div>
          <Button onClick={openAddDialog}>
            <Plus className="h-4 w-4 mr-2" /> Add Subject
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-4">
          <div className="relative w-full sm:flex-1 sm:max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search..." value={search} onChange={(e) => handleSearchChange(e.target.value)} className="pl-8" />
          </div>
          <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v === '__NONE__' ? '' : v); setPage(1); }}>
            <SelectTrigger className="w-full sm:w-36">
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__NONE__">All Status</SelectItem>
              <SelectItem value="ACTIVE">Active</SelectItem>
              <SelectItem value="INACTIVE">Inactive</SelectItem>
              <SelectItem value="DELETED">Deleted</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="rounded-sm border border-border overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Code</TableHead>
                <TableHead>Course</TableHead>
                <TableHead>Semester</TableHead>
                <TableHead>Credits</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-32">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">Loading...</TableCell>
                </TableRow>
              ) : data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">No subjects found</TableCell>
                </TableRow>
              ) : data.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.name}</TableCell>
                  <TableCell>{item.code}</TableCell>
                  <TableCell>{item.course?.name || '-'}</TableCell>
                  <TableCell>{item.semester?.name || '-'}</TableCell>
                  <TableCell>{item.credits || '-'}</TableCell>
                  <TableCell><StatusBadge status={item.deletedAt ? 'DELETED' : item.status} /></TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      {!item.deletedAt ? (
                        <>
                          <Button variant="ghost" size="icon" onClick={() => openEditDialog(item)} title="Edit">
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => setDeletingItem(item)} title="Delete">
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </>
                      ) : (
                        <Button variant="ghost" size="sm" onClick={() => setRestoringItem(item)} title="Restore">
                          <RotateCcw className="h-4 w-4 mr-1" /> Restore
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <PaginationControls page={meta.page} limit={meta.limit} total={meta.total} totalPages={meta.totalPages} onPageChange={setPage} onLimitChange={setLimit} />
      </CardContent>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingItem ? 'Edit Subject' : 'Add Subject'}</DialogTitle>
            <DialogDescription>{editingItem ? 'Update subject details' : 'Create a new subject'}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="subj-name">Name <span className="text-destructive">*</span></Label>
                <Input id="subj-name" value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Subject name" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="subj-code">Code <span className="text-destructive">*</span></Label>
                <Input id="subj-code" value={form.code} onChange={(e) => setForm(f => ({ ...f, code: e.target.value }))} placeholder="e.g. CS101" />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Course</Label>
                <Select value={form.courseId} onValueChange={(v) => setForm(f => ({ ...f, courseId: v === '__NONE__' ? '' : v }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select course" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__NONE__">None</SelectItem>
                    {courses.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Semester</Label>
                <Select value={form.semesterId} onValueChange={(v) => setForm(f => ({ ...f, semesterId: v === '__NONE__' ? '' : v }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select semester" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__NONE__">None</SelectItem>
                    {semesters.map((s) => (
                      <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="subj-credits">Credits (1-20)</Label>
                <Input id="subj-credits" type="number" min={1} max={20} value={form.credits} onChange={(e) => setForm(f => ({ ...f, credits: e.target.value }))} placeholder="e.g. 4" />
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={form.status} onValueChange={(v) => setForm(f => ({ ...f, status: v }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ACTIVE">Active</SelectItem>
                    <SelectItem value="INACTIVE">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="subj-desc">Description</Label>
              <Textarea id="subj-desc" value={form.description} onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Optional description" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={!!deletingItem} onClose={() => setDeletingItem(null)} onConfirm={handleDelete} title="Delete Subject" description={`Are you sure you want to delete "${deletingItem?.name}"? This can be undone.`} loading={deleting} />
      <ConfirmDialog open={!!restoringItem} onClose={() => setRestoringItem(null)} onConfirm={handleRestore} title="Restore Subject" description={`Restore "${restoringItem?.name}"?`} confirmText="Restore" loading={restoring} variant="default" />
    </Card>
  );
}

function ChaptersSection() {
  const [data, setData] = useState<Chapter[]>([]);
  const [meta, setMeta] = useState<MetaData>({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Chapter | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingItem, setDeletingItem] = useState<Chapter | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [subjects, setSubjects] = useState<{ id: string; name: string }[]>([]);
  const [form, setForm] = useState<Record<string, string>>({ subjectId: '', name: '', description: '', orderNumber: '' });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { page: String(page), limit: String(limit) };
      if (search) params.search = search;
      const res = await fetchList<Chapter>('/chapters', params);
      setData(res.data);
      if (res.meta) setMeta(res.meta);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to fetch');
    } finally {
      setLoading(false);
    }
  }, [search, page, limit]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const fetchSubjects = async () => {
    try {
      const subs = await fetchApi<{ id: string; name: string }[]>('/subjects?limit=500');
      setSubjects(Array.isArray(subs) ? subs : []);
    } catch {
      setSubjects([]);
    }
  };

  const handleSearchChange = (value: string) => { setSearch(value); setPage(1); };

  const openAddDialog = async () => {
    setEditingItem(null);
    setForm({ subjectId: '', name: '', description: '', orderNumber: '' });
    await fetchSubjects();
    setDialogOpen(true);
  };

  const openEditDialog = async (item: Chapter) => {
    setEditingItem(item);
    setForm({ subjectId: item.subjectId, name: item.name, description: item.description || '', orderNumber: String(item.orderNumber) });
    await fetchSubjects();
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (!form.subjectId) { toast.error('Subject is required'); return; }
    if (!form.name?.trim()) { toast.error('Name is required'); return; }
    if (form.name.length > 200) { toast.error('Name max 200 characters'); return; }
    if (!form.orderNumber || Number(form.orderNumber) < 1) { toast.error('Order number must be positive'); return; }
    setSaving(true);
    try {
      const body: Record<string, unknown> = { subjectId: form.subjectId, name: form.name.trim(), orderNumber: Number(form.orderNumber) };
      if (form.description?.trim()) body.description = form.description.trim();
      if (editingItem) {
        await fetchApi(`/chapters/${editingItem.id}`, { method: 'PUT', body: JSON.stringify(body) });
        toast.success('Chapter updated');
      } else {
        await fetchApi('/chapters', { method: 'POST', body: JSON.stringify(body) });
        toast.success('Chapter created');
      }
      setDialogOpen(false);
      fetchData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingItem) return;
    setDeleting(true);
    try {
      await fetchApi(`/chapters/${deletingItem.id}`, { method: 'DELETE' });
      toast.success('Chapter deleted');
      setDeletingItem(null);
      fetchData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <CardTitle>Chapters</CardTitle>
            <CardDescription>Manage chapters under subjects</CardDescription>
          </div>
          <Button onClick={openAddDialog}>
            <Plus className="h-4 w-4 mr-2" /> Add Chapter
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-4">
          <div className="relative w-full sm:flex-1 sm:max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search..." value={search} onChange={(e) => handleSearchChange(e.target.value)} className="pl-8" />
          </div>
        </div>
        <div className="rounded-sm border border-border overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Subject</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Order</TableHead>
                <TableHead className="w-24">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">Loading...</TableCell>
                </TableRow>
              ) : data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">No chapters found</TableCell>
                </TableRow>
              ) : data.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{item.subject?.name || '-'}</TableCell>
                  <TableCell className="font-medium">{item.name}</TableCell>
                  <TableCell className="max-w-xs truncate">{item.description || '-'}</TableCell>
                  <TableCell>{item.orderNumber}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon" onClick={() => openEditDialog(item)} title="Edit">
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => setDeletingItem(item)} title="Delete">
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <PaginationControls page={meta.page} limit={meta.limit} total={meta.total} totalPages={meta.totalPages} onPageChange={setPage} onLimitChange={setLimit} />
      </CardContent>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingItem ? 'Edit Chapter' : 'Add Chapter'}</DialogTitle>
            <DialogDescription>{editingItem ? 'Update chapter details' : 'Create a new chapter'}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Subject <span className="text-destructive">*</span></Label>
              <Select value={form.subjectId} onValueChange={(v) => setForm(f => ({ ...f, subjectId: v }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Select subject" />
                </SelectTrigger>
                <SelectContent>
                  {subjects.map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="chap-name">Name <span className="text-destructive">*</span></Label>
              <Input id="chap-name" value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Chapter name" maxLength={200} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="chap-desc">Description</Label>
              <Textarea id="chap-desc" value={form.description} onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Optional description" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="chap-order">Order Number <span className="text-destructive">*</span></Label>
              <Input id="chap-order" type="number" min={1} value={form.orderNumber} onChange={(e) => setForm(f => ({ ...f, orderNumber: e.target.value }))} placeholder="e.g. 1" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={!!deletingItem} onClose={() => setDeletingItem(null)} onConfirm={handleDelete} title="Delete Chapter" description={`Are you sure you want to delete "${deletingItem?.name}"?`} loading={deleting} />
    </Card>
  );
}

function TopicsSection() {
  const [data, setData] = useState<Topic[]>([]);
  const [meta, setMeta] = useState<MetaData>({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Topic | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingItem, setDeletingItem] = useState<Topic | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [chapters, setChapters] = useState<{ id: string; name: string }[]>([]);
  const [form, setForm] = useState<Record<string, string>>({ chapterId: '', name: '', description: '', orderNumber: '' });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { page: String(page), limit: String(limit) };
      if (search) params.search = search;
      const res = await fetchList<Topic>('/topics', params);
      setData(res.data);
      if (res.meta) setMeta(res.meta);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to fetch');
    } finally {
      setLoading(false);
    }
  }, [search, page, limit]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const fetchChapters = async () => {
    try {
      const chaps = await fetchApi<{ id: string; name: string }[]>('/chapters?limit=500');
      setChapters(Array.isArray(chaps) ? chaps : []);
    } catch {
      setChapters([]);
    }
  };

  const handleSearchChange = (value: string) => { setSearch(value); setPage(1); };

  const openAddDialog = async () => {
    setEditingItem(null);
    setForm({ chapterId: '', name: '', description: '', orderNumber: '' });
    await fetchChapters();
    setDialogOpen(true);
  };

  const openEditDialog = async (item: Topic) => {
    setEditingItem(item);
    setForm({ chapterId: item.chapterId, name: item.name, description: item.description || '', orderNumber: String(item.orderNumber) });
    await fetchChapters();
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (!form.chapterId) { toast.error('Chapter is required'); return; }
    if (!form.name?.trim()) { toast.error('Name is required'); return; }
    if (form.name.length > 200) { toast.error('Name max 200 characters'); return; }
    if (!form.orderNumber || Number(form.orderNumber) < 1) { toast.error('Order number must be positive'); return; }
    setSaving(true);
    try {
      const body: Record<string, unknown> = { chapterId: form.chapterId, name: form.name.trim(), orderNumber: Number(form.orderNumber) };
      if (form.description?.trim()) body.description = form.description.trim();
      if (editingItem) {
        await fetchApi(`/topics/${editingItem.id}`, { method: 'PUT', body: JSON.stringify(body) });
        toast.success('Topic updated');
      } else {
        await fetchApi('/topics', { method: 'POST', body: JSON.stringify(body) });
        toast.success('Topic created');
      }
      setDialogOpen(false);
      fetchData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingItem) return;
    setDeleting(true);
    try {
      await fetchApi(`/topics/${deletingItem.id}`, { method: 'DELETE' });
      toast.success('Topic deleted');
      setDeletingItem(null);
      fetchData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <CardTitle>Topics</CardTitle>
            <CardDescription>Manage topics under chapters</CardDescription>
          </div>
          <Button onClick={openAddDialog}>
            <Plus className="h-4 w-4 mr-2" /> Add Topic
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-4">
          <div className="relative w-full sm:flex-1 sm:max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search..." value={search} onChange={(e) => handleSearchChange(e.target.value)} className="pl-8" />
          </div>
        </div>
        <div className="rounded-sm border border-border overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Chapter</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Order</TableHead>
                <TableHead className="w-24">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">Loading...</TableCell>
                </TableRow>
              ) : data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">No topics found</TableCell>
                </TableRow>
              ) : data.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{item.chapter?.name || '-'}</TableCell>
                  <TableCell className="font-medium">{item.name}</TableCell>
                  <TableCell className="max-w-xs truncate">{item.description || '-'}</TableCell>
                  <TableCell>{item.orderNumber}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon" onClick={() => openEditDialog(item)} title="Edit">
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => setDeletingItem(item)} title="Delete">
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <PaginationControls page={meta.page} limit={meta.limit} total={meta.total} totalPages={meta.totalPages} onPageChange={setPage} onLimitChange={setLimit} />
      </CardContent>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingItem ? 'Edit Topic' : 'Add Topic'}</DialogTitle>
            <DialogDescription>{editingItem ? 'Update topic details' : 'Create a new topic'}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Chapter <span className="text-destructive">*</span></Label>
              <Select value={form.chapterId} onValueChange={(v) => setForm(f => ({ ...f, chapterId: v }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Select chapter" />
                </SelectTrigger>
                <SelectContent>
                  {chapters.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="topic-name">Name <span className="text-destructive">*</span></Label>
              <Input id="topic-name" value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Topic name" maxLength={200} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="topic-desc">Description</Label>
              <Textarea id="topic-desc" value={form.description} onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Optional description" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="topic-order">Order Number <span className="text-destructive">*</span></Label>
              <Input id="topic-order" type="number" min={1} value={form.orderNumber} onChange={(e) => setForm(f => ({ ...f, orderNumber: e.target.value }))} placeholder="e.g. 1" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={!!deletingItem} onClose={() => setDeletingItem(null)} onConfirm={handleDelete} title="Delete Topic" description={`Are you sure you want to delete "${deletingItem?.name}"?`} loading={deleting} />
    </Card>
  );
}

function LearningOutcomesSection() {
  const [data, setData] = useState<LearningOutcome[]>([]);
  const [meta, setMeta] = useState<MetaData>({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<LearningOutcome | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingItem, setDeletingItem] = useState<LearningOutcome | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [topics, setTopics] = useState<{ id: string; name: string }[]>([]);
  const [form, setForm] = useState<Record<string, string>>({ topicId: '', description: '' });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { page: String(page), limit: String(limit) };
      if (search) params.search = search;
      const res = await fetchList<LearningOutcome>('/learning-outcomes', params);
      setData(res.data);
      if (res.meta) setMeta(res.meta);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to fetch');
    } finally {
      setLoading(false);
    }
  }, [search, page, limit]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const fetchTopics = async () => {
    try {
      const tops = await fetchApi<{ id: string; name: string }[]>('/topics?limit=500');
      setTopics(Array.isArray(tops) ? tops : []);
    } catch {
      setTopics([]);
    }
  };

  const handleSearchChange = (value: string) => { setSearch(value); setPage(1); };

  const openAddDialog = async () => {
    setEditingItem(null);
    setForm({ topicId: '', description: '' });
    await fetchTopics();
    setDialogOpen(true);
  };

  const openEditDialog = async (item: LearningOutcome) => {
    setEditingItem(item);
    setForm({ topicId: item.topicId, description: item.description });
    await fetchTopics();
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (!form.topicId) { toast.error('Topic is required'); return; }
    if (!form.description?.trim()) { toast.error('Description is required'); return; }
    if (form.description.length > 1000) { toast.error('Description max 1000 characters'); return; }
    setSaving(true);
    try {
      const body = { topicId: form.topicId, description: form.description.trim() };
      if (editingItem) {
        await fetchApi(`/learning-outcomes/${editingItem.id}`, { method: 'PUT', body: JSON.stringify(body) });
        toast.success('Learning outcome updated');
      } else {
        await fetchApi('/learning-outcomes', { method: 'POST', body: JSON.stringify(body) });
        toast.success('Learning outcome created');
      }
      setDialogOpen(false);
      fetchData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingItem) return;
    setDeleting(true);
    try {
      await fetchApi(`/learning-outcomes/${deletingItem.id}`, { method: 'DELETE' });
      toast.success('Learning outcome deleted');
      setDeletingItem(null);
      fetchData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <CardTitle>Learning Outcomes</CardTitle>
            <CardDescription>Manage learning outcomes for topics</CardDescription>
          </div>
          <Button onClick={openAddDialog}>
            <Plus className="h-4 w-4 mr-2" /> Add Learning Outcome
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-4">
          <div className="relative w-full sm:flex-1 sm:max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search..." value={search} onChange={(e) => handleSearchChange(e.target.value)} className="pl-8" />
          </div>
        </div>
        <div className="rounded-sm border border-border overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Topic</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="w-24">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={3} className="h-24 text-center text-muted-foreground">Loading...</TableCell>
                </TableRow>
              ) : data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="h-24 text-center text-muted-foreground">No learning outcomes found</TableCell>
                </TableRow>
              ) : data.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{item.topic?.name || '-'}</TableCell>
                  <TableCell className="max-w-md truncate">{item.description}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon" onClick={() => openEditDialog(item)} title="Edit">
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => setDeletingItem(item)} title="Delete">
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <PaginationControls page={meta.page} limit={meta.limit} total={meta.total} totalPages={meta.totalPages} onPageChange={setPage} onLimitChange={setLimit} />
      </CardContent>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingItem ? 'Edit Learning Outcome' : 'Add Learning Outcome'}</DialogTitle>
            <DialogDescription>{editingItem ? 'Update learning outcome' : 'Create a new learning outcome'}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Topic <span className="text-destructive">*</span></Label>
              <Select value={form.topicId} onValueChange={(v) => setForm(f => ({ ...f, topicId: v }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Select topic" />
                </SelectTrigger>
                <SelectContent>
                  {topics.map((t) => (
                    <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="lo-desc">Description <span className="text-destructive">*</span></Label>
              <Textarea id="lo-desc" value={form.description} onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Describe the learning outcome" maxLength={1000} rows={4} />
              <p className="text-xs text-muted-foreground">{form.description.length}/1000</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={!!deletingItem} onClose={() => setDeletingItem(null)} onConfirm={handleDelete} title="Delete Learning Outcome" description={`Are you sure you want to delete this learning outcome?`} loading={deleting} />
    </Card>
  );
}

const TABS = [
  { id: 'departments', label: 'Departments' },
  { id: 'academic-years', label: 'Academic Years' },
  { id: 'semesters', label: 'Semesters' },
  { id: 'courses', label: 'Courses' },
  { id: 'subjects', label: 'Subjects' },
  { id: 'chapters', label: 'Chapters' },
  { id: 'topics', label: 'Topics' },
  { id: 'learning-outcomes', label: 'Learning Outcomes' },
] as const;

type TabId = typeof TABS[number]['id'];

export default function AcademicPage() {
  const [activeTab, setActiveTab] = useState<TabId>('departments');

  return (
    <div className="space-y-6">
      <div className="border-b border-foreground/15 pb-5 space-y-1.5">
        <p className="editorial-kicker text-brass flex items-center gap-2">
          <span className="inline-block h-px w-5 bg-brass" aria-hidden="true" />
          <span>Academic registry · Hierarchy</span>
        </p>
        <h1 className="font-display text-[30px] font-medium leading-[1.1] tracking-[-0.025em] text-foreground sm:text-[34px]">
          Academic structure
        </h1>
        <p className="text-[13.5px] text-muted-foreground">Manage the academic hierarchy &mdash; departments, courses, subjects, and more.</p>
      </div>

      <div className="border-b border-border">
        <div className="flex overflow-x-auto -mb-px gap-1 scrollbar-hide">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`whitespace-nowrap px-3.5 py-2.5 font-mono text-[11px] uppercase tracking-[0.08em] border-b-2 transition-colors ${
                activeTab === tab.id
                  ? 'border-primary text-foreground'
                  : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'departments' && <DepartmentsSection />}
      {activeTab === 'academic-years' && <AcademicYearsSection />}
      {activeTab === 'semesters' && <SemestersSection />}
      {activeTab === 'courses' && <CoursesSection />}
      {activeTab === 'subjects' && <SubjectsSection />}
      {activeTab === 'chapters' && <ChaptersSection />}
      {activeTab === 'topics' && <TopicsSection />}
      {activeTab === 'learning-outcomes' && <LearningOutcomesSection />}
    </div>
  );
}
