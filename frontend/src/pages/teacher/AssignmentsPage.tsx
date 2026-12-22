import { useState, useEffect } from 'react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Badge } from '../../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '../../components/ui/table';
import { Plus, Eye, Loader2, CheckCircle, Clock, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';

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

const statusColors: Record<string, string> = {
  DRAFT: 'bg-brass-500/15 text-brass-600 dark:bg-brass-400/15 dark:text-brass-300 border border-brass-500/25 dark:border-brass-400/30', PUBLISHED: 'bg-pine-600/10 text-pine-700 dark:bg-pine-400/15 dark:text-pine-300 border border-pine-600/25 dark:border-pine-400/30',
  CLOSED: 'bg-secondary text-muted-foreground border border-border', ARCHIVED: 'bg-oxblood-500/10 text-oxblood-600 dark:bg-oxblood-400/15 dark:text-oxblood-300 border border-oxblood-500/25 dark:border-oxblood-400/30',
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold sm:text-2xl">My Assignments</h1>
        <Button size="sm" onClick={() => { setEditId(null); setForm({}); setShowForm(true); }}><Plus className="h-4 w-4 mr-1" />Create Assignment</Button>
      </div>

      {analytics && (
        <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-3 sm:gap-4">
          <Card><CardHeader className="p-3"><CardTitle className="text-xs">Total</CardTitle></CardHeader><CardContent className="p-3 pt-0"><p className="text-xl sm:text-2xl font-bold">{analytics.totalAssignments}</p></CardContent></Card>
          <Card><CardHeader className="p-3"><CardTitle className="text-xs">Published</CardTitle></CardHeader><CardContent className="p-3 pt-0"><p className="text-xl sm:text-2xl font-bold">{analytics.publishedAssignments}</p></CardContent></Card>
          <Card><CardHeader className="p-3"><CardTitle className="text-xs">Pending Review</CardTitle></CardHeader><CardContent className="p-3 pt-0"><p className="text-xl sm:text-2xl font-bold">{analytics.pendingReviews}</p></CardContent></Card>
        </div>
      )}

      <Card>
        <CardHeader className="pb-3"><CardTitle>Filters</CardTitle></CardHeader>
        <CardContent>
          <Input placeholder="Search assignments..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="max-w-md" />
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
                <TableHead>Marks</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead>Submissions</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={8} className="text-center py-8"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></TableCell></TableRow>
              ) : assignments.length === 0 ? (
                <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">No assignments</TableCell></TableRow>
              ) : assignments.map((a: any) => (
                <TableRow key={a.id}>
                  <TableCell className="font-medium">{a.title}</TableCell>
                  <TableCell>{a.subject?.name}</TableCell>
                  <TableCell>{a.batch?.name}</TableCell>
                  <TableCell>{a.totalMarks}</TableCell>
                  <TableCell>{new Date(a.dueDate).toLocaleDateString()}</TableCell>
                  <TableCell>{a._count?.submissions || 0}</TableCell>
                  <TableCell><Badge className={statusColors[a.status]}>{a.status}</Badge></TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="sm" onClick={() => { setViewAssignment(a); setShowView(true); }}><Eye className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="sm" onClick={() => handleViewSubmissions(a.id)}><CheckCircle className="h-4 w-4" /></Button>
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

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Create Assignment</DialogTitle></DialogHeader>
          <div className="grid gap-4">
            <div><Label>Title *</Label><Input value={form.title || ''} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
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
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div><Label>Total Marks *</Label><Input type="number" value={form.totalMarks || ''} onChange={(e) => setForm({ ...form, totalMarks: e.target.value })} /></div>
              <div><Label>Due Date *</Label><Input type="datetime-local" value={form.dueDate || ''} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} /></div>
            </div>
            <div><Label>Description</Label>
              <textarea className="flex min-h-[80px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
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
            <div className="grid gap-3 text-sm">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div><Label>Subject</Label><p>{viewAssignment.subject?.name}</p></div>
                <div><Label>Batch</Label><p>{viewAssignment.batch?.name}</p></div>
                <div><Label>Marks</Label><p>{viewAssignment.totalMarks}</p></div>
                <div><Label>Due</Label><p>{new Date(viewAssignment.dueDate).toLocaleDateString()}</p></div>
              </div>
              {viewAssignment.description && <div><Label>Description</Label><p className="whitespace-pre-wrap">{viewAssignment.description}</p></div>}
              {viewAssignment.instructions && <div><Label>Instructions</Label><p className="whitespace-pre-wrap">{viewAssignment.instructions}</p></div>}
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
                  <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground">No submissions</TableCell></TableRow>
                ) : submissions.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell>{s.student?.firstName} {s.student?.lastName} ({s.student?.studentId})</TableCell>
                    <TableCell><Badge className={s.status === 'GRADED' ? 'bg-pine-600/10 text-pine-700 dark:bg-pine-400/15 dark:text-pine-300 border border-pine-600/25 dark:border-pine-400/30' : s.status === 'SUBMITTED' || s.status === 'LATE_SUBMITTED' ? 'bg-harbour-500/10 text-harbour-600 dark:bg-harbour-400/15 dark:text-harbour-300 border border-harbour-500/25 dark:border-harbour-400/30' : 'bg-secondary text-muted-foreground border border-border'}>{s.status}</Badge></TableCell>
                    <TableCell>{s.submittedAt ? new Date(s.submittedAt).toLocaleString() : '-'}</TableCell>
                    <TableCell>{s.isLate ? <Badge className="bg-brass-500/15 text-brass-600 dark:bg-brass-400/15 dark:text-brass-300 border border-brass-500/25 dark:border-brass-400/30">Late</Badge> : '-'}</TableCell>
                    <TableCell>{s.fileName ? <a href={`${API_BASE}/assignments/teacher/submissions/${s.id}/download`} className="text-primary underline text-xs" target="_blank">Download</a> : '-'}</TableCell>
                    <TableCell>{s.marks !== null && s.marks !== undefined ? s.marks : '-'}</TableCell>
                    <TableCell className="max-w-[150px] truncate">{s.feedback || '-'}</TableCell>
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
