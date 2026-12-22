import { useState, useEffect } from 'react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Badge } from '../../components/ui/badge';
import { Card, CardContent } from '../../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '../../components/ui/table';
import { Plus, Eye, Loader2, CheckCircle, Clock, XCircle, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { DashboardHero } from '@/components/dashboard/DashboardPrimitives';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

interface Assignment {
  id: string; title: string; totalMarks: number; dueDate: string; status: string; description?: string; instructions?: string;
  allowLateSubmission: boolean; lateSubmissionDays: number; latePenaltyPercent?: number; resubmissionAllowed: boolean;
  subject: { name: string }; batch: { name: string };
  _count: { submissions: number };
}

interface Submission {
  id: string; marks?: number; feedback?: string; status: string; submittedAt?: string; isLate: boolean;
  fileName?: string; filePath?: string;
  student: { firstName: string; lastName: string; studentId: string };
}

const statusVariants: Record<string, 'warning' | 'success' | 'secondary' | 'destructive'> = {
  DRAFT: 'warning',
  PUBLISHED: 'success',
  CLOSED: 'secondary',
  ARCHIVED: 'destructive',
};

export default function TeacherAssignmentsPage() {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [analytics, setAnalytics] = useState<any>(null);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [viewAssignment, setViewAssignment] = useState<any>(null);
  const [showView, setShowView] = useState(false);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [showSubmissions, setShowSubmissions] = useState(false);
  const [submissionsLoading, setSubmissionsLoading] = useState(false);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  const [reviewForm, setReviewForm] = useState<Record<string, string>>({});

  const fetchAssignments = async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams({ search, page: String(page), limit: '20', sortBy: 'createdAt', sortOrder: 'desc' });
      const res = await fetch(`${API_BASE}/assignments/teacher/assignments?${sp}`, { credentials: 'include' });
      const json = await res.json();
      if (json.success) { setAssignments(json.data); }
    } catch { toast.error('Failed to load'); } finally { setLoading(false); }
  };

  const fetchAnalytics = async () => {
    try {
      const res = await fetch(`${API_BASE}/assignments/teacher/analytics`, { credentials: 'include' });
      const json = await res.json();
      if (json.success) setAnalytics(json.data);
    } catch { /* ignore */ }
  };

  const fetchReferenceData = async () => {
    try {
      const [sRes, bRes] = await Promise.all([
        fetch(`${API_BASE}/subjects?limit=200`, { credentials: 'include' }),
        fetch(`${API_BASE}/batches?limit=200&teacherId=me`, { credentials: 'include' }),
      ]);
      const [sJson, bJson] = await Promise.all([sRes.json(), bRes.json()]);
      if (sJson.success) setSubjects(sJson.data);
      if (bJson.success) setBatches(bJson.data);
    } catch { /* ignore */ }
  };

  useEffect(() => { fetchAnalytics(); fetchReferenceData(); }, []);
  useEffect(() => { fetchAssignments(); }, [search, page]);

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

  const handlePublish = async (id: string) => {
    const res = await fetch(`${API_BASE}/assignments/teacher/assignments/${id}/publish`, { method: 'POST', credentials: 'include' });
    const json = await res.json();
    if (json.success) { toast.success('Published'); window.location.reload(); }
    else toast.error(json.message || 'Publish failed');
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete?')) return;
    const res = await fetch(`${API_BASE}/assignments/teacher/assignments/${id}`, { method: 'DELETE', credentials: 'include' });
    const json = await res.json();
    if (json.success) { toast.success('Deleted'); window.location.reload(); }
    else toast.error(json.message || 'Delete failed');
  };

  const handleViewSubmissions = async (id: string) => {
    setSubmissionsLoading(true);
    setShowSubmissions(true);
    try {
      const res = await fetch(`${API_BASE}/assignments/teacher/assignments/${id}/submissions`, { credentials: 'include' });
      const json = await res.json();
      if (json.success) setSubmissions(json.data);
    } catch { toast.error('Failed'); } finally { setSubmissionsLoading(false); }
  };

  const handleReview = async (submissionId: string) => {
    try {
      const res = await fetch(`${API_BASE}/assignments/teacher/submissions/${submissionId}/review`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
        body: JSON.stringify({ marks: Number(reviewForm[submissionId + '_marks']), feedback: reviewForm[submissionId + '_feedback'] || null }),
      });
      const json = await res.json();
      if (json.success) { toast.success('Graded'); setReviewForm({}); handleViewSubmissions(json.data.assignmentId); }
      else toast.error(json.message || 'Review failed');
    } catch { toast.error('Review failed'); }
  };

  return (
    <div className="space-y-6">
      <DashboardHero
        eyebrow="Coursework ledger"
        title="My Assignments"
        description="Draft, publish, and evaluate learner submissions across your cohorts."
        action={
          <Button size="sm" onClick={() => { setEditId(null); setForm({}); setShowForm(true); }}>
            <Plus className="h-4 w-4" />
            Create Assignment
          </Button>
        }
      />

      {analytics && (
        <div className="grid divide-y divide-border border-b border-foreground/15 min-[360px]:grid-cols-3 min-[360px]:divide-x min-[360px]:divide-y-0">
          <div className="px-5 py-4">
            <p className="editorial-kicker text-muted-foreground">Total</p>
            <p className="mt-2 font-display text-3xl font-medium leading-none text-foreground tabular-nums">
              {analytics.totalAssignments}
            </p>
          </div>
          <div className="px-5 py-4">
            <p className="editorial-kicker text-muted-foreground">Published</p>
            <p className="mt-2 font-display text-3xl font-medium leading-none text-pine-600 dark:text-pine-300 tabular-nums">
              {analytics.publishedAssignments}
            </p>
          </div>
          <div className="px-5 py-4">
            <p className="editorial-kicker text-muted-foreground">Pending Review</p>
            <p className="mt-2 font-display text-3xl font-medium leading-none text-brass-600 dark:text-brass-300 tabular-nums">
              {analytics.pendingReviews}
            </p>
          </div>
        </div>
      )}

      <div className="relative w-full max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Search assignments..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="pl-9" />
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Subject</TableHead>
                <TableHead>Batch</TableHead>
                <TableHead>Marks</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead>Submissions</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={8} className="py-10 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin text-muted-foreground" /></TableCell></TableRow>
              ) : assignments.length === 0 ? (
                <TableRow><TableCell colSpan={8} className="py-10 text-center font-mono text-xs text-muted-foreground">No assignments</TableCell></TableRow>
              ) : assignments.map((a: any) => (
                <TableRow key={a.id}>
                  <TableCell className="font-medium text-foreground">{a.title}</TableCell>
                  <TableCell className="text-[12.5px]">{a.subject?.name}</TableCell>
                  <TableCell className="text-[12.5px] text-muted-foreground">{a.batch?.name}</TableCell>
                  <TableCell className="font-mono tabular-nums">{a.totalMarks}</TableCell>
                  <TableCell className="font-mono text-[12px] text-muted-foreground tabular-nums">{new Date(a.dueDate).toLocaleDateString()}</TableCell>
                  <TableCell className="font-mono tabular-nums">{a._count?.submissions || 0}</TableCell>
                  <TableCell><Badge variant={statusVariants[a.status] || 'secondary'}>{a.status}</Badge></TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="sm" title="View assignment" aria-label="View assignment" onClick={() => { setViewAssignment(a); setShowView(true); }}><Eye className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="sm" title="Review submissions" aria-label="Review submissions" onClick={() => handleViewSubmissions(a.id)}><CheckCircle className="h-4 w-4 text-pine-600 dark:text-pine-300" /></Button>
                      {a.status === 'DRAFT' && <Button variant="ghost" size="sm" title="Publish assignment" aria-label="Publish assignment" onClick={() => handlePublish(a.id)}><Clock className="h-4 w-4 text-brass-600 dark:text-brass-300" /></Button>}
                      <Button variant="ghost" size="sm" title="Delete assignment" aria-label="Delete assignment" onClick={() => handleDelete(a.id)}><XCircle className="h-4 w-4 text-oxblood-600 dark:text-oxblood-300" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Create Assignment</DialogTitle></DialogHeader>
          <div className="grid gap-4">
            <div className="space-y-1.5"><Label>Title *</Label><Input value={form.title || ''} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5"><Label>Batch *</Label>
                <Select value={form.batchId || ''} onValueChange={(v) => setForm({ ...form, batchId: v })}>
                  <SelectTrigger><SelectValue placeholder="Batch" /></SelectTrigger>
                  <SelectContent>{batches.map((b: any) => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>Subject *</Label>
                <Select value={form.subjectId || ''} onValueChange={(v) => setForm({ ...form, subjectId: v })}>
                  <SelectTrigger><SelectValue placeholder="Subject" /></SelectTrigger>
                  <SelectContent>{subjects.map((s: any) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5"><Label>Total Marks *</Label><Input type="number" value={form.totalMarks || ''} onChange={(e) => setForm({ ...form, totalMarks: e.target.value })} /></div>
              <div className="space-y-1.5"><Label>Due Date *</Label><Input type="datetime-local" value={form.dueDate || ''} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} /></div>
            </div>
            <div className="space-y-1.5"><Label>Description</Label>
              <textarea
                className="flex min-h-[80px] w-full rounded-sm border border-input bg-card px-3 py-2 text-[13.5px] text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                value={form.description || ''}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving}>{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showView} onOpenChange={setShowView}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{viewAssignment?.title}</DialogTitle></DialogHeader>
          {viewAssignment && (
            <div className="grid gap-4 text-[13.5px]">
              <dl className="grid grid-cols-1 gap-3 border-y border-border py-3 sm:grid-cols-2">
                <div><dt className="editorial-kicker text-muted-foreground">Subject</dt><dd className="mt-1 font-medium">{viewAssignment.subject?.name}</dd></div>
                <div><dt className="editorial-kicker text-muted-foreground">Batch</dt><dd className="mt-1 font-medium">{viewAssignment.batch?.name}</dd></div>
                <div><dt className="editorial-kicker text-muted-foreground">Marks</dt><dd className="mt-1 font-mono font-medium tabular-nums">{viewAssignment.totalMarks}</dd></div>
                <div><dt className="editorial-kicker text-muted-foreground">Due</dt><dd className="mt-1 font-mono text-[12.5px] tabular-nums">{new Date(viewAssignment.dueDate).toLocaleDateString()}</dd></div>
              </dl>
              {viewAssignment.description && <div><Label>Description</Label><p className="mt-1 whitespace-pre-wrap leading-relaxed text-muted-foreground">{viewAssignment.description}</p></div>}
              {viewAssignment.instructions && <div><Label>Instructions</Label><p className="mt-1 whitespace-pre-wrap leading-relaxed text-muted-foreground">{viewAssignment.instructions}</p></div>}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={showSubmissions} onOpenChange={setShowSubmissions}>
        <DialogContent className="max-h-[80vh] max-w-3xl overflow-y-auto">
          <DialogHeader><DialogTitle>Submissions</DialogTitle></DialogHeader>
          {submissionsLoading ? (
            <div className="py-8"><Loader2 className="mx-auto h-5 w-5 animate-spin text-muted-foreground" /></div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead>Late</TableHead>
                  <TableHead>File</TableHead>
                  <TableHead>Marks</TableHead>
                  <TableHead>Feedback</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {submissions.length === 0 ? (
                  <TableRow><TableCell colSpan={8} className="py-8 text-center font-mono text-xs text-muted-foreground">No submissions</TableCell></TableRow>
                ) : submissions.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell>
                      <span className="font-medium text-foreground">{s.student?.firstName} {s.student?.lastName}</span>
                      <span className="block font-mono text-[11px] text-muted-foreground">{s.student?.studentId}</span>
                    </TableCell>
                    <TableCell>
                      <Badge variant={s.status === 'GRADED' ? 'success' : s.status === 'SUBMITTED' || s.status === 'LATE_SUBMITTED' ? 'default' : 'secondary'}>
                        {s.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-[11.5px] text-muted-foreground tabular-nums">{s.submittedAt ? new Date(s.submittedAt).toLocaleString() : '-'}</TableCell>
                    <TableCell>{s.isLate ? <Badge variant="warning">Late</Badge> : '-'}</TableCell>
                    <TableCell>{s.fileName ? <a href={`${API_BASE}/assignments/teacher/submissions/${s.id}/download`} className="font-mono text-[11px] uppercase tracking-[0.06em] text-primary underline decoration-brass/60 underline-offset-4 hover:decoration-brass" target="_blank">Download</a> : '-'}</TableCell>
                    <TableCell className="font-mono tabular-nums">{s.marks !== null && s.marks !== undefined ? s.marks : '-'}</TableCell>
                    <TableCell className="max-w-[150px] truncate text-[12.5px]">{s.feedback || '-'}</TableCell>
                    <TableCell className="text-right">
                      {s.status !== 'GRADED' && (
                        <Button variant="outline" size="sm" onClick={() => {
                          const marks = prompt('Enter marks:');
                          if (marks) handleReview(s.id);
                        }}>Grade</Button>
                      )}
                    </TableCell>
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
