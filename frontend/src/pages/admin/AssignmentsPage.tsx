import { useState, useEffect } from 'react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Badge } from '../../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '../../components/ui/table';
import { Plus, Eye, Loader2, FileDown, CheckCircle, XCircle, Clock } from 'lucide-react';
import toast from 'react-hot-toast';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

interface Assignment {
  id: string; subjectId: string; teacherId: string; batchId: string;
  title: string; description?: string; instructions?: string; totalMarks: number;
  publishDate?: string; dueDate: string; allowLateSubmission: boolean;
  lateSubmissionDays: number; latePenaltyPercent?: number; resubmissionAllowed: boolean;
  status: string; createdAt: string;
  subject: { id: string; name: string };
  teacher: { id: string; firstName: string; lastName: string };
  batch: { id: string; name: string };
  _count: { submissions: number };
}

interface Submission {
  id: string; assignmentId: string; studentId: string; fileName?: string; content?: string;
  marks?: number; feedback?: string; status: string; submittedAt?: string; reviewedAt?: string;
  isLate: boolean;
  student: { id: string; firstName: string; lastName: string; studentId: string };
}

interface Meta { page: number; limit: number; total: number; totalPages: number; }

const statusColors: Record<string, string> = {
  DRAFT: 'bg-brass-500/15 text-brass-600 dark:bg-brass-400/15 dark:text-brass-300 border border-brass-500/25 dark:border-brass-400/30',
  PUBLISHED: 'bg-pine-600/10 text-pine-700 dark:bg-pine-400/15 dark:text-pine-300 border border-pine-600/25 dark:border-pine-400/30',
  CLOSED: 'bg-secondary text-muted-foreground border border-border',
  ARCHIVED: 'bg-oxblood-500/10 text-oxblood-600 dark:bg-oxblood-400/15 dark:text-oxblood-300 border border-oxblood-500/25 dark:border-oxblood-400/30',
};

const submissionStatusColors: Record<string, string> = {
  NOT_SUBMITTED: 'bg-secondary text-muted-foreground border border-border',
  SUBMITTED: 'bg-primary-soft text-primary-soft-foreground border border-primary/25',
  LATE_SUBMITTED: 'bg-brass-500/15 text-brass-700 dark:bg-brass-400/15 dark:text-brass-300 border border-brass-500/30 dark:border-brass-400/30',
  UNDER_REVIEW: 'bg-pine-600/10 text-pine-700 dark:bg-pine-400/15 dark:text-pine-300 border border-pine-600/25 dark:border-pine-400/30',
  GRADED: 'bg-pine-600/10 text-pine-700 dark:bg-pine-400/15 dark:text-pine-300 border border-pine-600/25 dark:border-pine-400/30',
};

function buildQuery(params: Record<string, string | number | boolean | undefined>) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '' && v !== 'ALL') sp.set(k, String(v)); });
  return sp.toString();
}

export default function AssignmentsPage() {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [meta, setMeta] = useState<Meta>({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [analytics, setAnalytics] = useState<any>(null);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [viewAssignment, setViewAssignment] = useState<Assignment | null>(null);
  const [showView, setShowView] = useState(false);
  const [viewSubmissions, setViewSubmissions] = useState<Submission[]>([]);
  const [submissionsLoading, setSubmissionsLoading] = useState(false);
  const [showSubmissions, setShowSubmissions] = useState(false);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);

  const fetchAssignments = async () => {
    setLoading(true);
    try {
      const q = buildQuery({ search, status: statusFilter, page, limit, sortBy: 'createdAt', sortOrder: 'desc' });
      const res = await fetch(`${API_BASE}/assignments/admin/assignments?${q}`, { credentials: 'include' });
      const json = await res.json();
      if (json.success) { setAssignments(json.data); setMeta(json.meta); }
    } catch { toast.error('Failed to load assignments'); } finally { setLoading(false); }
  };

  const fetchAnalytics = async () => {
    try {
      const res = await fetch(`${API_BASE}/assignments/admin/analytics`, { credentials: 'include' });
      const json = await res.json();
      if (json.success) setAnalytics(json.data);
    } catch { /* ignore */ }
  };

  const fetchReferenceData = async () => {
    try {
      const [tRes, sRes, bRes] = await Promise.all([
        fetch(`${API_BASE}/teachers?limit=200`, { credentials: 'include' }),
        fetch(`${API_BASE}/subjects?limit=200`, { credentials: 'include' }),
        fetch(`${API_BASE}/batches?limit=200`, { credentials: 'include' }),
      ]);
      const [tJson, sJson, bJson] = await Promise.all([tRes.json(), sRes.json(), bRes.json()]);
      if (tJson.success) setTeachers(tJson.data);
      if (sJson.success) setSubjects(sJson.data);
      if (bJson.success) setBatches(bJson.data);
    } catch { /* ignore */ }
  };

  useEffect(() => { fetchAnalytics(); fetchReferenceData(); }, []);
  useEffect(() => { fetchAssignments(); }, [search, statusFilter, page, limit]);

  const handleView = async (a: Assignment) => {
    setViewAssignment(a);
    setShowView(true);
  };

  const handleShowSubmissions = async (assignmentId: string) => {
    setSubmissionsLoading(true);
    setShowSubmissions(true);
    try {
      const res = await fetch(`${API_BASE}/assignments/teacher/assignments/${assignmentId}/submissions`, { credentials: 'include' });
      const json = await res.json();
      if (json.success) setViewSubmissions(json.data);
    } catch { toast.error('Failed to load submissions'); } finally { setSubmissionsLoading(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this assignment?')) return;
    try {
      const res = await fetch(`${API_BASE}/assignments/teacher/assignments/${id}`, { method: 'DELETE', credentials: 'include' });
      const json = await res.json();
      if (json.success) { toast.success('Assignment deleted'); window.location.reload(); }
      else toast.error(json.message || 'Delete failed');
    } catch { toast.error('Delete failed'); }
  };

  const handlePublish = async (id: string) => {
    try {
      const res = await fetch(`${API_BASE}/assignments/teacher/assignments/${id}/publish`, { method: 'POST', credentials: 'include' });
      const json = await res.json();
      if (json.success) { toast.success('Assignment published'); window.location.reload(); }
      else toast.error(json.message || 'Publish failed');
    } catch { toast.error('Publish failed'); }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const method = editId ? 'PUT' : 'POST';
      const url = editId ? `${API_BASE}/assignments/teacher/assignments/${editId}` : `${API_BASE}/assignments/teacher/assignments`;
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(form) });
      const json = await res.json();
      if (json.success) { toast.success(editId ? 'Updated' : 'Created'); setShowForm(false); window.location.reload(); }
      else toast.error(json.message || 'Save failed');
    } catch { toast.error('Save failed'); } finally { setSaving(false); }
  };

  const handleExport = async (format: string) => {
    try {
      const q = buildQuery({ search, status: statusFilter, format });
      const res = await fetch(`${API_BASE}/assignments/admin/export?${q}`, { credentials: 'include' });
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = `assignments.${format}`; a.click();
      window.URL.revokeObjectURL(url);
    } catch { toast.error('Export failed'); }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-foreground/15 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="editorial-kicker text-brass flex items-center gap-2">
            <span className="inline-block h-px w-5 bg-brass" aria-hidden="true" />
            <span>Academic assessments · Coursework</span>
          </p>
          <h1 className="font-display text-[30px] font-medium leading-[1.1] tracking-[-0.025em] text-foreground sm:text-[34px]">
            Assignment management
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => handleExport('csv')}><FileDown className="h-4 w-4" />CSV</Button>
          <Button variant="outline" size="sm" onClick={() => handleExport('xlsx')}><FileDown className="h-4 w-4" />Excel</Button>
          <Button size="sm" onClick={() => { setEditId(null); setForm({}); setShowForm(true); }}><Plus className="h-4 w-4" />Add Assignment</Button>
        </div>
      </div>

      {analytics && (
        <div className="grid grid-cols-2 divide-x divide-y divide-border rounded-sm border border-border bg-card sm:grid-cols-4 xl:grid-cols-7 xl:divide-y-0">
          {[
            { label: 'Total', value: analytics.totalAssignments },
            { label: 'Published', value: analytics.publishedAssignments },
            { label: 'Draft', value: analytics.draftAssignments },
            { label: 'Closed', value: analytics.closedAssignments },
            { label: 'Submissions', value: analytics.totalSubmissions },
            { label: 'Graded', value: analytics.gradedSubmissions },
            { label: 'Avg marks', value: analytics.averageMarks },
          ].map((item) => (
            <div key={item.label} className="flex flex-col justify-between gap-2 px-4 py-3.5">
              <span className="editorial-kicker text-muted-foreground">{item.label}</span>
              <p className="font-display text-[28px] font-medium leading-none tabular-nums text-foreground">{item.value}</p>
            </div>
          ))}
        </div>
      )}

      <Card>
        <CardHeader className="pb-3"><CardTitle>Filters</CardTitle></CardHeader>
        <CardContent>
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-4">
            <div className="w-full sm:flex-1 sm:min-w-[200px]"><Input placeholder="Search assignments..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} /></div>
            <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
              <SelectTrigger className="w-full sm:w-[150px]"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Statuses</SelectItem>
                <SelectItem value="DRAFT">Draft</SelectItem>
                <SelectItem value="PUBLISHED">Published</SelectItem>
                <SelectItem value="CLOSED">Closed</SelectItem>
                <SelectItem value="ARCHIVED">Archived</SelectItem>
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
                <TableHead>Subject</TableHead>
                <TableHead>Batch</TableHead>
                <TableHead>Teacher</TableHead>
                <TableHead>Marks</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead>Submissions</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={9} className="text-center py-8"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></TableCell></TableRow>
              ) : assignments.length === 0 ? (
                <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">No assignments found</TableCell></TableRow>
              ) : assignments.map((a) => (
                <TableRow key={a.id}>
                  <TableCell className="font-medium">{a.title}</TableCell>
                  <TableCell>{a.subject?.name}</TableCell>
                  <TableCell>{a.batch?.name}</TableCell>
                  <TableCell>{a.teacher?.firstName} {a.teacher?.lastName}</TableCell>
                  <TableCell>{a.totalMarks}</TableCell>
                  <TableCell>{new Date(a.dueDate).toLocaleDateString()}</TableCell>
                  <TableCell>{a._count?.submissions || 0}</TableCell>
                  <TableCell><Badge className={statusColors[a.status] || ''}>{a.status}</Badge></TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="sm" onClick={() => handleView(a)}><Eye className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="sm" onClick={() => handleShowSubmissions(a.id)}><CheckCircle className="h-4 w-4" /></Button>
                      {a.status === 'DRAFT' && <Button variant="ghost" size="sm" onClick={() => handlePublish(a.id)}><Clock className="h-4 w-4" /></Button>}
                      <Button variant="ghost" size="sm" onClick={() => handleDelete(a.id)}><XCircle className="h-4 w-4" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {meta.totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2">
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
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editId ? 'Edit' : 'Create'} Assignment</DialogTitle><DialogDescription>Fill in the details</DialogDescription></DialogHeader>
          <div className="grid gap-4">
            <div><Label>Title *</Label><Input value={form.title || ''} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-2">
              <div><Label>Batch *</Label>
                <Select value={form.batchId || ''} onValueChange={(v) => setForm({ ...form, batchId: v })}>
                  <SelectTrigger><SelectValue placeholder="Batch" /></SelectTrigger>
                  <SelectContent>{batches.map((b: any) => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Subject *</Label>
                <Select value={form.subjectId || ''} onValueChange={(v) => setForm({ ...form, subjectId: v })}>
                  <SelectTrigger><SelectValue placeholder="Subject" /></SelectTrigger>
                  <SelectContent>{subjects.map((s: any) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Teacher *</Label>
                <Select value={form.teacherId || ''} onValueChange={(v) => setForm({ ...form, teacherId: v })}>
                  <SelectTrigger><SelectValue placeholder="Teacher" /></SelectTrigger>
                  <SelectContent>{teachers.map((t: any) => <SelectItem key={t.id} value={t.id}>{t.firstName} {t.lastName}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-2">
              <div><Label>Total Marks *</Label><Input type="number" value={form.totalMarks || ''} onChange={(e) => setForm({ ...form, totalMarks: e.target.value })} /></div>
              <div><Label>Due Date *</Label><Input type="datetime-local" value={form.dueDate || ''} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} /></div>
            </div>
            <div><Label>Description</Label>
              <textarea className="flex min-h-[80px] w-full rounded-sm border border-input bg-background px-3 py-2 text-sm" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div><Label>Instructions</Label>
              <textarea className="flex min-h-[80px] w-full rounded-sm border border-input bg-background px-3 py-2 text-sm" value={form.instructions || ''} onChange={(e) => setForm({ ...form, instructions: e.target.value })} />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-2">
              <div><Label>Late Days</Label><Input type="number" value={form.lateSubmissionDays || '0'} onChange={(e) => setForm({ ...form, lateSubmissionDays: e.target.value })} /></div>
              <div><Label>Penalty %</Label><Input type="number" value={form.latePenaltyPercent || ''} onChange={(e) => setForm({ ...form, latePenaltyPercent: e.target.value })} /></div>
              <div><Label>Status</Label>
                <Select value={form.status || 'DRAFT'} onValueChange={(v) => setForm({ ...form, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="DRAFT">Draft</SelectItem>
                    <SelectItem value="PUBLISHED">Published</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving}>{saving ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showView} onOpenChange={setShowView}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{viewAssignment?.title}</DialogTitle></DialogHeader>
          {viewAssignment && (
            <div className="grid gap-3">
              <div className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
                <div><Label>Subject</Label><p>{viewAssignment.subject?.name}</p></div>
                <div><Label>Batch</Label><p>{viewAssignment.batch?.name}</p></div>
                <div><Label>Teacher</Label><p>{viewAssignment.teacher?.firstName} {viewAssignment.teacher?.lastName}</p></div>
                <div><Label>Total Marks</Label><p>{viewAssignment.totalMarks}</p></div>
                <div><Label>Due Date</Label><p>{new Date(viewAssignment.dueDate).toLocaleDateString()}</p></div>
                <div><Label>Status</Label><Badge className={statusColors[viewAssignment.status]}>{viewAssignment.status}</Badge></div>
              </div>
              {viewAssignment.description && <div><Label>Description</Label><p className="text-sm whitespace-pre-wrap">{viewAssignment.description}</p></div>}
              {viewAssignment.instructions && <div><Label>Instructions</Label><p className="text-sm whitespace-pre-wrap">{viewAssignment.instructions}</p></div>}
              {viewAssignment.publishDate && <div><Label>Publish Date</Label><p className="text-sm">{new Date(viewAssignment.publishDate).toLocaleDateString()}</p></div>}
              <div className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
                <div><Label>Late Submission</Label><p>{viewAssignment.allowLateSubmission ? 'Allowed' : 'Not Allowed'}</p></div>
                <div><Label>Resubmission</Label><p>{viewAssignment.resubmissionAllowed ? 'Allowed' : 'Not Allowed'}</p></div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={showSubmissions} onOpenChange={setShowSubmissions}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Submissions</DialogTitle></DialogHeader>
          {submissionsLoading ? (
            <div className="py-8"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Marks</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead>Late</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {viewSubmissions.length === 0 ? (
                  <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">No submissions</TableCell></TableRow>
                ) : viewSubmissions.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell>{s.student?.firstName} {s.student?.lastName} ({s.student?.studentId})</TableCell>
                    <TableCell><Badge className={submissionStatusColors[s.status] || ''}>{s.status}</Badge></TableCell>
                    <TableCell>{s.marks !== undefined && s.marks !== null ? s.marks : '-'}</TableCell>
                    <TableCell>{s.submittedAt ? new Date(s.submittedAt).toLocaleString() : '-'}</TableCell>
                    <TableCell>{s.isLate ? <Badge className="bg-brass-500/15 text-brass-600 dark:bg-brass-400/15 dark:text-brass-300 border border-brass-500/25 dark:border-brass-400/30">Late</Badge> : '-'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
