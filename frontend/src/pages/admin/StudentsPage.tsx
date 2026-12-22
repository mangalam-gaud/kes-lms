import { useState, useEffect, useCallback } from 'react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Badge } from '../../components/ui/badge';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '../../components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../../components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select';
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from '../../components/ui/table';
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Upload,
  Download,
  FileSpreadsheet,
  Eye,
  Filter,
  Loader2,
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

interface Department {
  id: string;
  name: string;
}

interface Course {
  id: string;
  name: string;
}

interface Semester {
  id: string;
  name: string;
}

interface Batch {
  id: string;
  name: string;
}

interface StudentBatch {
  id: string;
  rollNumber: string;
  batch: Batch;
}

interface Student {
  id: string;
  studentId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  gender?: string;
  dateOfBirth?: string;
  profilePhoto?: string;
  enrollmentYear?: number;
  status: string;
  department?: Department;
  course?: Course;
  currentSemester?: Semester;
  batches: StudentBatch[];
  user: { id: string; email: string; username: string };
  createdAt: string;
}

interface Meta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface ImportPreviewRow {
  row: number;
  studentId?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  errors: string[];
}

interface ImportResult {
  imported: number;
  failed: number;
  errors: { row: number; error: string }[];
}

const STATUS_OPTIONS = ['ALL', 'ACTIVE', 'INACTIVE', 'SUSPENDED', 'GRADUATED', 'DELETED'] as const;

const statusBadgeVariant: Record<string, 'success' | 'secondary' | 'destructive' | 'default' | 'warning'> = {
  ACTIVE: 'success',
  INACTIVE: 'secondary',
  SUSPENDED: 'destructive',
  GRADUATED: 'default',
  DELETED: 'warning',
};

function StudentFormFields({
  form,
  setForm,
  departments,
  courses,
  semesters,
  batches,
  isEdit,
}: {
  form: Record<string, string>;
  setForm: (v: Record<string, string>) => void;
  departments: Department[];
  courses: Course[];
  semesters: Semester[];
  batches: Batch[];
  isEdit: boolean;
}) {
  const update = (key: string, value: string) => setForm({ ...form, [key]: value });

  return (
    <div className="grid gap-4 py-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="studentId">Student ID *</Label>
          <Input id="studentId" value={form.studentId || ''} onChange={(e) => update('studentId', e.target.value)} disabled={isEdit} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="status">Status</Label>
          <Select value={form.status || 'ACTIVE'} onValueChange={(v) => update('status', v)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.filter((s) => s !== 'ALL').map((s) => (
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
        <div className="space-y-2">
          <Label htmlFor="courseId">Course</Label>
          <Select value={form.courseId || ''} onValueChange={(v) => update('courseId', v === '__NONE__' ? '' : v)}>
            <SelectTrigger><SelectValue placeholder="Select course" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="__NONE__">None</SelectItem>
              {courses.map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="currentSemesterId">Semester</Label>
          <Select value={form.currentSemesterId || ''} onValueChange={(v) => update('currentSemesterId', v === '__NONE__' ? '' : v)}>
            <SelectTrigger><SelectValue placeholder="Select semester" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="__NONE__">None</SelectItem>
              {semesters.map((s) => (
                <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="batchId">Batch</Label>
          <Select value={form.batchId || ''} onValueChange={(v) => update('batchId', v === '__NONE__' ? '' : v)}>
            <SelectTrigger><SelectValue placeholder="Select batch" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="__NONE__">None</SelectItem>
              {batches.map((b) => (
                <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="rollNumber">Roll Number {form.batchId ? '*' : ''}</Label>
        <Input id="rollNumber" value={form.rollNumber || ''} onChange={(e) => update('rollNumber', e.target.value)} />
      </div>
    </div>
  );
}

export default function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [meta, setMeta] = useState<Meta>({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({
    departmentId: '',
    courseId: '',
    batchId: '',
    status: 'ALL',
    includeDeleted: false,
  });
  const [sortBy] = useState('createdAt');
  const [sortOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

  const [departments, setDepartments] = useState<Department[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);

  const [studentDialogOpen, setStudentDialogOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingStudent, setDeletingStudent] = useState<Student | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [profileDialogOpen, setProfileDialogOpen] = useState(false);
  const [profileStudent, setProfileStudent] = useState<Student | null>(null);

  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importPreview, setImportPreview] = useState<{ valid: ImportPreviewRow[]; invalid: ImportPreviewRow[]; total: number; validCount: number; invalidCount: number } | null>(null);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);

  const [filterOpen, setFilterOpen] = useState(false);

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', String(limit));
      if (search) params.set('search', search);
      if (filters.departmentId) params.set('departmentId', filters.departmentId);
      if (filters.courseId) params.set('courseId', filters.courseId);
      if (filters.batchId) params.set('batchId', filters.batchId);
      if (filters.status !== 'ALL') params.set('status', filters.status);
      if (filters.includeDeleted) params.set('includeDeleted', 'true');
      params.set('sortBy', sortBy);
      params.set('sortOrder', sortOrder);
      const result = await fetchApi(`/students?${params}`);
      setStudents(result.data);
      setMeta(result.meta);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load students';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [page, limit, search, filters, sortBy, sortOrder]);

  const fetchReferenceData = useCallback(async () => {
    try {
      const [deptData, courseData, semData, batchData] = await Promise.all([
        fetchApi('/departments'),
        fetchApi('/courses'),
        fetchApi('/semesters'),
        fetchApi('/batches'),
      ]);
      setDepartments(Array.isArray(deptData) ? deptData : deptData?.data || []);
      setCourses(Array.isArray(courseData) ? courseData : courseData?.data || []);
      setSemesters(Array.isArray(semData) ? semData : semData?.data || []);
      setBatches(Array.isArray(batchData) ? batchData : batchData?.data || []);
    } catch {
      toast.error('Failed to load reference data');
    }
  }, []);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  useEffect(() => {
    fetchReferenceData();
  }, [fetchReferenceData]);

  const handleSearch = useCallback(() => {
    setPage(1);
    fetchStudents();
  }, [fetchStudents]);

  const clearFilters = useCallback(() => {
    setFilters({ departmentId: '', courseId: '', batchId: '', status: 'ALL', includeDeleted: false });
    setSearch('');
    setPage(1);
  }, []);

  const openAddDialog = useCallback(() => {
    setEditingStudent(null);
    setForm({
      studentId: '',
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      gender: '',
      dateOfBirth: '',
      departmentId: '',
      courseId: '',
      currentSemesterId: '',
      batchId: '',
      rollNumber: '',
      status: 'ACTIVE',
    });
    setStudentDialogOpen(true);
  }, []);

  const openEditDialog = useCallback((student: Student) => {
    setEditingStudent(student);
    setForm({
      studentId: student.studentId,
      firstName: student.firstName,
      lastName: student.lastName,
      email: student.email,
      phone: student.phone || '',
      gender: student.gender || '',
      dateOfBirth: student.dateOfBirth ? student.dateOfBirth.slice(0, 10) : '',
      departmentId: student.department?.id || '',
      courseId: student.course?.id || '',
      currentSemesterId: student.currentSemester?.id || '',
      batchId: student.batches[0]?.batch?.id || '',
      rollNumber: student.batches[0]?.rollNumber || '',
      status: student.status,
    });
    setStudentDialogOpen(true);
  }, []);

  const handleSave = useCallback(async () => {
    if (!form.studentId || !form.firstName || !form.lastName || !form.email) {
      toast.error('Please fill required fields');
      return;
    }
    setSaving(true);
    try {
      const body: Record<string, string> = {};
      body.studentId = form.studentId;
      body.firstName = form.firstName;
      body.lastName = form.lastName;
      body.email = form.email;
      if (form.phone) body.phone = form.phone;
      if (form.gender) body.gender = form.gender;
      if (form.dateOfBirth) body.dateOfBirth = form.dateOfBirth;
      if (form.departmentId) body.departmentId = form.departmentId;
      if (form.courseId) body.courseId = form.courseId;
      if (form.currentSemesterId) body.currentSemesterId = form.currentSemesterId;
      if (form.batchId) body.batchId = form.batchId;
      if (form.rollNumber) body.rollNumber = form.rollNumber;
      if (editingStudent) body.status = form.status;

      if (editingStudent) {
        await fetchApi(`/students/${editingStudent.id}`, {
          method: 'PUT',
          body: JSON.stringify(body),
        });
        toast.success('Student updated');
      } else {
        await fetchApi('/students', {
          method: 'POST',
          body: JSON.stringify(body),
        });
        toast.success('Student created');
      }
      setStudentDialogOpen(false);
      fetchStudents();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Save failed';
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }, [form, editingStudent, fetchStudents]);

  const openDeleteDialog = useCallback((student: Student) => {
    setDeletingStudent(student);
    setDeleteDialogOpen(true);
  }, []);

  const handleDelete = useCallback(async () => {
    if (!deletingStudent) return;
    setDeleting(true);
    try {
      if (deletingStudent.status === 'DELETED') {
        await fetchApi(`/students/${deletingStudent.id}/restore`, { method: 'PATCH' });
        toast.success('Student restored');
      } else {
        await fetchApi(`/students/${deletingStudent.id}`, { method: 'DELETE' });
        toast.success('Student deleted');
      }
      setDeleteDialogOpen(false);
      setDeletingStudent(null);
      fetchStudents();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Operation failed';
      toast.error(message);
    } finally {
      setDeleting(false);
    }
  }, [deletingStudent, fetchStudents]);

  const openProfile = useCallback((student: Student) => {
    setProfileStudent(student);
    setProfileDialogOpen(true);
  }, []);

  const handleExport = useCallback(async (format: 'csv' | 'excel') => {
    try {
      const params = new URLSearchParams();
      params.set('format', format);
      if (search) params.set('search', search);
      if (filters.departmentId) params.set('departmentId', filters.departmentId);
      if (filters.courseId) params.set('courseId', filters.courseId);
      if (filters.batchId) params.set('batchId', filters.batchId);
      if (filters.status !== 'ALL') params.set('status', filters.status);
      const res = await fetch(`${API_BASE}/students/export?${params}`, {
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `students.${format === 'csv' ? 'csv' : 'xlsx'}`;
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success(`Exported as ${format.toUpperCase()}`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Export failed';
      toast.error(message);
    }
  }, [search, filters]);

  const handleImportFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportFile(file);
    setImportResult(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const params = new URLSearchParams({ preview: 'true' });
      const res = await fetch(`${API_BASE}/students/import?${params}`, {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Preview failed');
      setImportPreview(json.data);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Preview failed';
      toast.error(message);
      setImportFile(null);
      setImportPreview(null);
    }
  }, []);

  const handleImportConfirm = useCallback(async () => {
    if (!importFile) return;
    setImporting(true);
    setImportResult(null);
    try {
      const formData = new FormData();
      formData.append('file', importFile);
      const res = await fetch(`${API_BASE}/students/import`, {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Import failed');
      setImportResult(json.data);
      toast.success(`Imported ${json.data.imported} students`);
      setImportPreview(null);
      setImportFile(null);
      fetchStudents();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Import failed';
      toast.error(message);
    } finally {
      setImporting(false);
    }
  }, [importFile, fetchStudents]);

  const closeImport = useCallback(() => {
    setImportDialogOpen(false);
    setImportFile(null);
    setImportPreview(null);
    setImportResult(null);
  }, []);

  const formatDate = (d: string | undefined | null) => {
    if (!d) return '-';
    return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(d));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-foreground/15 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="editorial-kicker text-brass flex items-center gap-2">
            <span className="inline-block h-px w-5 bg-brass" aria-hidden="true" />
            <span>Academic registry · Enrolment</span>
          </p>
          <h1 className="font-display text-[30px] font-medium leading-[1.1] tracking-[-0.025em] text-foreground sm:text-[34px]">
            Student management
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={openAddDialog}>
            <Plus className="h-4 w-4" /> Add Student
          </Button>
          <Button variant="outline" onClick={() => setImportDialogOpen(true)}>
            <Upload className="h-4 w-4" /> Import
          </Button>
          <Button variant="outline" onClick={() => handleExport('csv')}>
            <Download className="h-4 w-4" /> Export (CSV)
          </Button>
          <Button variant="outline" onClick={() => handleExport('excel')}>
            <FileSpreadsheet className="h-4 w-4" /> Export (Excel)
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Students</CardTitle>
            <Button variant="ghost" size="sm" onClick={() => setFilterOpen(!filterOpen)}>
              <Filter className="mr-2 h-4 w-4" /> Filters
            </Button>
          </div>
          <CardDescription>{meta.total} student{meta.total !== 1 ? 's' : ''} found</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search by ID, name, email or phone..."
                  className="pl-9"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleSearch(); }}
                />
              </div>
              <Button className="w-full sm:w-auto" variant="secondary" onClick={handleSearch}>Search</Button>
            </div>

            {filterOpen && (
              <div className="flex flex-wrap items-end gap-3 rounded-sm border border-border bg-secondary/35 p-4">
                <div className="w-full space-y-1 sm:w-auto">
                  <Label className="text-xs">Department</Label>
                  <Select value={filters.departmentId} onValueChange={(v) => setFilters({ ...filters, departmentId: v === '__NONE__' ? '' : v })}>
                    <SelectTrigger className="w-full sm:w-44"><SelectValue placeholder="All Departments" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__NONE__">All Departments</SelectItem>
                      {departments.map((d) => (
                        <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="w-full space-y-1 sm:w-auto">
                  <Label className="text-xs">Course</Label>
                  <Select value={filters.courseId} onValueChange={(v) => setFilters({ ...filters, courseId: v === '__NONE__' ? '' : v })}>
                    <SelectTrigger className="w-full sm:w-44"><SelectValue placeholder="All Courses" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__NONE__">All Courses</SelectItem>
                      {courses.map((c) => (
                        <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="w-full space-y-1 sm:w-auto">
                  <Label className="text-xs">Batch</Label>
                  <Select value={filters.batchId} onValueChange={(v) => setFilters({ ...filters, batchId: v === '__NONE__' ? '' : v })}>
                    <SelectTrigger className="w-full sm:w-44"><SelectValue placeholder="All Batches" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__NONE__">All Batches</SelectItem>
                      {batches.map((b) => (
                        <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="w-full space-y-1 sm:w-auto">
                  <Label className="text-xs">Status</Label>
                  <Select value={filters.status} onValueChange={(v) => setFilters({ ...filters, status: v })}>
                    <SelectTrigger className="w-full sm:w-36"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {STATUS_OPTIONS.map((s) => (
                        <SelectItem key={s} value={s}>{s === 'ALL' ? 'All Status' : s}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center gap-2 pb-1">
                  <input
                    id="showDeleted"
                    type="checkbox"
                    className="h-4 w-4 rounded-sm border-input accent-primary"
                    checked={filters.includeDeleted}
                    onChange={(e) => setFilters({ ...filters, includeDeleted: e.target.checked })}
                  />
                  <Label htmlFor="showDeleted" className="text-xs cursor-pointer">Show Deleted</Label>
                </div>
                <Button variant="ghost" size="sm" onClick={clearFilters}>
                  <RotateCcw className="mr-1 h-3 w-3" /> Clear
                </Button>
              </div>
            )}

            {loading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : error ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <p className="text-destructive font-medium">{error}</p>
                <Button variant="outline" className="mt-4" onClick={fetchStudents}>Retry</Button>
              </div>
            ) : students.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <p className="text-muted-foreground">No students found</p>
                <Button variant="outline" className="mt-4" onClick={openAddDialog}>Add your first student</Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student ID</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Department</TableHead>
                      <TableHead>Course</TableHead>
                      <TableHead>Batch</TableHead>
                      <TableHead>Roll No</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead className="w-24">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {students.map((student) => (
                      <TableRow key={student.id}>
                        <TableCell>
                          <button
                            className="font-medium text-primary hover:underline cursor-pointer"
                            onClick={() => openProfile(student)}
                          >
                            {student.studentId}
                          </button>
                        </TableCell>
                        <TableCell>{student.firstName} {student.lastName}</TableCell>
                        <TableCell className="max-w-[200px] truncate">{student.email}</TableCell>
                        <TableCell>{student.department?.name || '-'}</TableCell>
                        <TableCell>{student.course?.name || '-'}</TableCell>
                        <TableCell>
                          {student.batches.map((sb) => sb.batch.name).join(', ') || '-'}
                        </TableCell>
                        <TableCell>
                          {student.batches.map((sb) => sb.rollNumber).join(', ') || '-'}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={statusBadgeVariant[student.status] || 'secondary'}
                            className={student.status === 'DELETED' ? 'line-through' : ''}
                          >
                            {student.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="whitespace-nowrap">{formatDate(student.createdAt)}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Button variant="ghost" size="icon" onClick={() => openProfile(student)} title="View">
                              <Eye className="h-4 w-4" />
                            </Button>
                            {student.status !== 'DELETED' && (
                              <Button variant="ghost" size="icon" onClick={() => openEditDialog(student)} title="Edit">
                                <Pencil className="h-4 w-4" />
                              </Button>
                            )}
                            <Button variant="ghost" size="icon" onClick={() => openDeleteDialog(student)} title={student.status === 'DELETED' ? 'Restore' : 'Delete'}>
                              {student.status === 'DELETED' ? <RotateCcw className="h-4 w-4" /> : <Trash2 className="h-4 w-4" />}
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}

            {!loading && !error && meta.totalPages > 1 && (
              <div className="flex flex-col gap-3 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                  <span>Show</span>
                  <Select value={String(limit)} onValueChange={(v) => { setLimit(Number(v)); setPage(1); }}>
                    <SelectTrigger className="h-8 w-16"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="20">20</SelectItem>
                      <SelectItem value="50">50</SelectItem>
                      <SelectItem value="100">100</SelectItem>
                    </SelectContent>
                  </Select>
                  <span>entries</span>
                  <span className="sm:ml-2">
                    Showing {meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1} to {Math.min(meta.page * meta.limit, meta.total)} of {meta.total}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}>
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  {Array.from({ length: meta.totalPages }, (_, i) => i + 1)
                    .filter((p) => p === 1 || p === meta.totalPages || Math.abs(p - page) <= 2)
                    .map((p, idx, arr) => (
                      <span key={p} className="flex items-center">
                        {idx > 0 && arr[idx - 1] !== p - 1 && <span className="px-1 text-muted-foreground">...</span>}
                        <Button
                          variant={page === p ? 'default' : 'outline'}
                          size="sm"
                          className="h-8 w-8 p-0"
                          onClick={() => setPage(p)}
                        >
                          {p}
                        </Button>
                      </span>
                    ))}
                  <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))} disabled={page >= meta.totalPages}>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Dialog open={studentDialogOpen} onOpenChange={setStudentDialogOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingStudent ? 'Edit Student' : 'Add Student'}</DialogTitle>
            <DialogDescription>
              {editingStudent ? 'Update student information' : 'Fill in the details to create a new student'}
            </DialogDescription>
          </DialogHeader>
          <StudentFormFields
            form={form}
            setForm={setForm}
            departments={departments}
            courses={courses}
            semesters={semesters}
            batches={batches}
            isEdit={!!editingStudent}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setStudentDialogOpen(false)} disabled={saving}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {editingStudent ? 'Update' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{deletingStudent?.status === 'DELETED' ? 'Restore Student' : 'Delete Student'}</DialogTitle>
            <DialogDescription>
              {deletingStudent?.status === 'DELETED'
                ? `Are you sure you want to restore ${deletingStudent?.firstName} ${deletingStudent?.lastName}?`
                : `Are you sure you want to delete ${deletingStudent?.firstName} ${deletingStudent?.lastName}? This action can be reversed later.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)} disabled={deleting}>Cancel</Button>
            <Button
              variant={deletingStudent?.status === 'DELETED' ? 'default' : 'destructive'}
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {deletingStudent?.status === 'DELETED' ? 'Restore' : 'Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={profileDialogOpen} onOpenChange={setProfileDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Student Profile</DialogTitle>
          </DialogHeader>
          {profileStudent && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <Label className="text-xs text-muted-foreground">Student ID</Label>
                  <p className="font-medium">{profileStudent.studentId}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Status</Label>
                  <p>
                    <Badge variant={statusBadgeVariant[profileStudent.status] || 'secondary'}>{profileStudent.status}</Badge>
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <Label className="text-xs text-muted-foreground">First Name</Label>
                  <p className="font-medium">{profileStudent.firstName}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Last Name</Label>
                  <p className="font-medium">{profileStudent.lastName}</p>
                </div>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Email</Label>
                <p className="font-medium break-all">{profileStudent.email}</p>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <Label className="text-xs text-muted-foreground">Phone</Label>
                  <p className="font-medium">{profileStudent.phone || '-'}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Gender</Label>
                  <p className="font-medium">{profileStudent.gender || '-'}</p>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <Label className="text-xs text-muted-foreground">Date of Birth</Label>
                  <p className="font-medium">{formatDate(profileStudent.dateOfBirth)}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Enrollment Year</Label>
                  <p className="font-medium">{profileStudent.enrollmentYear || '-'}</p>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <Label className="text-xs text-muted-foreground">Department</Label>
                  <p className="font-medium">{profileStudent.department?.name || '-'}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Course</Label>
                  <p className="font-medium">{profileStudent.course?.name || '-'}</p>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <Label className="text-xs text-muted-foreground">Current Semester</Label>
                  <p className="font-medium">{profileStudent.currentSemester?.name || '-'}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Batch</Label>
                  <p className="font-medium">{profileStudent.batches.map((sb) => sb.batch.name).join(', ') || '-'}</p>
                </div>
              </div>
              {profileStudent.batches.length > 0 && (
                <div>
                  <Label className="text-xs text-muted-foreground">Roll Number</Label>
                  <p className="font-medium">{profileStudent.batches.map((sb) => sb.rollNumber).join(', ')}</p>
                </div>
              )}
              <div>
                <Label className="text-xs text-muted-foreground">Created</Label>
                <p className="font-medium">{formatDate(profileStudent.createdAt)}</p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setProfileDialogOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={importDialogOpen} onOpenChange={(v) => { if (!importing) { setImportDialogOpen(v); if (!v) closeImport(); } }}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Import Students</DialogTitle>
            <DialogDescription>Upload an Excel file (.xlsx or .xls) to import students</DialogDescription>
          </DialogHeader>
          {!importPreview && !importResult && (
            <div className="space-y-4">
              <div
                className="flex flex-col items-center justify-center rounded-sm border border-dashed border-foreground/25 bg-secondary/30 p-12 text-center"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const file = e.dataTransfer.files[0];
                  if (file) {
                    const input = document.createElement('input');
                    const dt = new DataTransfer();
                    dt.items.add(file);
                    input.files = dt.files;
                    const event = new Event('change', { bubbles: true });
                    Object.defineProperty(event, 'target', { value: input, writable: false });
                    handleImportFileChange(event as unknown as React.ChangeEvent<HTMLInputElement>);
                  }
                }}
              >
                <Upload className="mb-4 h-10 w-10 text-muted-foreground" />
                <p className="mb-2 text-sm font-medium">Drag & drop your file here or click to browse</p>
                <p className="mb-4 text-xs text-muted-foreground">Supports .xlsx and .xls files</p>
                <Label htmlFor="importFile" className="cursor-pointer">
                  <Button variant="outline" type="button" asChild>
                    <span>Browse Files</span>
                  </Button>
                </Label>
                <input
                  id="importFile"
                  type="file"
                  accept=".xlsx,.xls"
                  className="hidden"
                  onChange={handleImportFileChange}
                />
              </div>
            </div>
          )}
          {importPreview && !importResult && (
            <div className="space-y-4">
              <p className="text-sm">
                <span className="text-pine-700 dark:text-pine-300 font-medium">{importPreview.validCount} valid</span>
                {' / '}
                <span className="text-oxblood-600 dark:text-oxblood-300 font-medium">{importPreview.invalidCount} invalid</span>
                {' rows found'}
              </p>
              {importPreview.invalid.length > 0 && (
                <div>
                  <h4 className="mb-2 text-sm font-medium text-oxblood-600 dark:text-oxblood-300">Invalid Rows</h4>
                  <div className="max-h-40 overflow-y-auto rounded-sm border border-border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Row</TableHead>
                          <TableHead>ID</TableHead>
                          <TableHead>Name</TableHead>
                          <TableHead>Email</TableHead>
                          <TableHead>Errors</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {importPreview.invalid.map((row) => (
                          <TableRow key={row.row}>
                            <TableCell>{row.row}</TableCell>
                            <TableCell>{row.studentId || '-'}</TableCell>
                            <TableCell>{row.firstName || ''} {row.lastName || ''}</TableCell>
                            <TableCell>{row.email || '-'}</TableCell>
                            <TableCell className="text-oxblood-600 dark:text-oxblood-300 text-xs">{row.errors.join('; ')}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}
              {importPreview.valid.length > 0 && (
                <div>
                  <h4 className="mb-2 text-sm font-medium text-pine-700 dark:text-pine-300">Valid Rows ({importPreview.validCount})</h4>
                  <div className="max-h-40 overflow-y-auto rounded-sm border border-border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Row</TableHead>
                          <TableHead>ID</TableHead>
                          <TableHead>Name</TableHead>
                          <TableHead>Email</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {importPreview.valid.map((row) => (
                          <TableRow key={row.row}>
                            <TableCell>{row.row}</TableCell>
                            <TableCell>{row.studentId || '-'}</TableCell>
                            <TableCell>{row.firstName || ''} {row.lastName || ''}</TableCell>
                            <TableCell>{row.email || '-'}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}
              <DialogFooter>
                <Button variant="outline" onClick={closeImport} disabled={importing}>Cancel</Button>
                <Button onClick={handleImportConfirm} disabled={importing || importPreview.validCount === 0}>
                  {importing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Import {importPreview.validCount} Students
                </Button>
              </DialogFooter>
            </div>
          )}
          {importResult && (
            <div className="space-y-4">
              <div className="rounded-sm border border-border bg-secondary/30 p-6 text-center">
                <p className="text-lg font-medium text-pine-700 dark:text-pine-300">Import Complete</p>
                <p className="text-sm text-muted-foreground mt-2">
                  {importResult.imported} imported, {importResult.failed} failed
                </p>
              </div>
              {importResult.errors.length > 0 && (
                <div className="max-h-40 overflow-y-auto rounded-sm border border-border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Row</TableHead>
                        <TableHead>Error</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {importResult.errors.map((e, i) => (
                        <TableRow key={i}>
                          <TableCell>{e.row}</TableCell>
                          <TableCell className="text-oxblood-600 dark:text-oxblood-300 text-xs">{e.error}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
              <DialogFooter>
                <Button onClick={closeImport}>Done</Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
