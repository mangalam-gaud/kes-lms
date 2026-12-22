import { useState, useEffect } from 'react';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Card, CardContent } from '../../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../../components/ui/dialog';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '../../components/ui/table';
import { Eye, Loader2, Upload } from 'lucide-react';
import toast from 'react-hot-toast';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

interface Assignment {
  id: string; title: string; totalMarks: number; dueDate: string; status: string; description?: string; instructions?: string;
  allowLateSubmission: boolean; lateSubmissionDays: number; latePenaltyPercent?: number; resubmissionAllowed: boolean;
  subject: { name: string }; batch: { name: string };
  submissions: { status: string; marks?: number; feedback?: string; submittedAt: string; isLate: boolean }[];
}

interface Submission {
  id: string; assignmentId: string; marks?: number; feedback?: string; status: string; submittedAt?: string; isLate: boolean;
  fileName?: string;
  assignment: { title: string; totalMarks: number; dueDate: string; subject: { name: string }; batch: { name: string } };
}

export default function StudentAssignmentsPage() {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState<any>(null);
  const [viewAssignment, setViewAssignment] = useState<Assignment | null>(null);
  const [showView, setShowView] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitContent, setSubmitContent] = useState('');
  const [submitFile, setSubmitFile] = useState<File | null>(null);
  const [showSubmit, setShowSubmit] = useState(false);
  const [submitAssignmentId, setSubmitAssignmentId] = useState('');
  const [tab, setTab] = useState<'assignments' | 'submissions'>('assignments');

  const fetchAssignments = async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams({ limit: '50', status: 'PUBLISHED' });
      const res = await fetch(`${API_BASE}/assignments/student/assignments?${sp}`, { credentials: 'include' });
      const json = await res.json();
      if (json.success) setAssignments(json.data);
    } catch { toast.error('Failed to load'); } finally { setLoading(false); }
  };

  const fetchSubmissions = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/assignments/student/submissions?limit=200`, { credentials: 'include' });
      const json = await res.json();
      if (json.success) setSubmissions(json.data);
    } catch { toast.error('Failed to load'); } finally { setLoading(false); }
  };

  const fetchAnalytics = async () => {
    try {
      const res = await fetch(`${API_BASE}/assignments/student/analytics`, { credentials: 'include' });
      const json = await res.json();
      if (json.success) setAnalytics(json.data);
    } catch { /* ignore */ }
  };

  useEffect(() => { fetchAnalytics(); }, []);
  useEffect(() => {
    if (tab === 'assignments') fetchAssignments();
    else fetchSubmissions();
  }, [tab]);

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      let url = `${API_BASE}/assignments/student/assignments/${submitAssignmentId}/submit`;
      let body: any;

      if (submitFile) {
        url = `${API_BASE}/assignments/student/assignments/${submitAssignmentId}/upload`;
        const formData = new FormData();
        formData.append('file', submitFile);
        if (submitContent.trim()) formData.append('content', submitContent);
        body = formData;
      } else {
        body = JSON.stringify({ content: submitContent });
      }

      const res = await fetch(url, {
        method: 'POST',
        headers: submitFile ? {} : { 'Content-Type': 'application/json' },
        credentials: 'include',
        body,
      });
      const json = await res.json();
      if (json.success) { toast.success('Submitted'); setShowSubmit(false); setSubmitContent(''); setSubmitFile(null); fetchSubmissions(); }
      else toast.error(json.message || 'Submit failed');
    } catch { toast.error('Submit failed'); } finally { setSubmitting(false); }
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col gap-4 border-b border-foreground/15 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="editorial-kicker flex items-center gap-2 text-brass">
            <span className="inline-block h-px w-5 bg-brass" aria-hidden="true" />
            <span>Coursework ledger</span>
          </p>
          <h1 className="font-display text-[30px] font-medium leading-[1.08] tracking-[-0.025em] text-foreground sm:text-[34px]">
            Assignments
          </h1>
          <p className="text-[13.5px] text-muted-foreground">
            Review published coursework, submit responses, and track graded marks.
          </p>
        </div>
        <div className="flex w-fit shrink-0 divide-x divide-border rounded-sm border border-border bg-secondary/40">
          <button
            type="button"
            onClick={() => setTab('assignments')}
            className={`px-3.5 py-2 text-[12.5px] font-medium transition-colors ${
              tab === 'assignments'
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
            }`}
          >
            Assignments
          </button>
          <button
            type="button"
            onClick={() => setTab('submissions')}
            className={`px-3.5 py-2 text-[12.5px] font-medium transition-colors ${
              tab === 'submissions'
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
            }`}
          >
            My Submissions
          </button>
        </div>
      </div>

      {analytics && (
        <div className="grid divide-y divide-border border-b border-foreground/15 sm:grid-cols-2 sm:divide-y-0 md:grid-cols-4 md:divide-x">
          {[
            { label: 'Total', value: analytics.total, tone: 'text-foreground' },
            { label: 'Submitted', value: analytics.submitted, tone: 'text-primary' },
            { label: 'Graded', value: analytics.graded, tone: 'text-pine-600 dark:text-pine-300' },
            { label: 'Pending', value: analytics.pending, tone: analytics.pending > 0 ? 'text-brass-600 dark:text-brass-300' : 'text-foreground' },
          ].map((item, idx) => (
            <div
              key={item.label}
              className={`px-5 py-4 ${idx % 2 === 1 ? 'sm:border-l sm:border-border md:border-l-0' : ''} ${idx >= 2 ? 'sm:border-t sm:border-border md:border-t-0' : ''}`}
            >
              <p className="editorial-kicker text-muted-foreground">{item.label}</p>
              <p className={`mt-2 font-display text-[32px] font-medium leading-none tabular-nums ${item.tone}`}>
                {item.value}
              </p>
            </div>
          ))}
        </div>
      )}

      {tab === 'assignments' ? (
        <Card>
          <CardContent className="p-0 sm:p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead>Marks</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={6} className="py-10 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin text-brass" /></TableCell></TableRow>
                ) : assignments.length === 0 ? (
                  <TableRow><TableCell colSpan={6} className="py-12 text-center font-mono text-[12px] text-muted-foreground">No assignments published yet. New coursework from your faculty will appear here.</TableCell></TableRow>
                ) : assignments.map((a: any) => {
                  const subStatus = a.submissions?.[0]?.status;
                  const badgeVariant =
                    subStatus === 'GRADED'
                      ? 'success'
                      : subStatus === 'SUBMITTED' || subStatus === 'LATE_SUBMITTED'
                      ? 'warning'
                      : 'secondary';
                  return (
                    <TableRow key={a.id}>
                      <TableCell className="font-medium text-foreground">{a.title}</TableCell>
                      <TableCell className="text-muted-foreground">{a.subject?.name}</TableCell>
                      <TableCell className="font-mono text-[12px] tabular-nums">{new Date(a.dueDate).toLocaleDateString()}</TableCell>
                      <TableCell className="font-mono text-[12px] tabular-nums">{a.totalMarks}</TableCell>
                      <TableCell>
                        <Badge variant={badgeVariant}>{subStatus ? subStatus.replace(/_/g, ' ') : 'Not submitted'}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="sm" aria-label={`View ${a.title}`} onClick={() => { setViewAssignment(a); setShowView(true); }}><Eye className="h-3.5 w-3.5" /></Button>
                          <Button variant="ghost" size="sm" aria-label={`Submit ${a.title}`} onClick={() => { setSubmitAssignmentId(a.id); setSubmitContent(''); setShowSubmit(true); }}><Upload className="h-3.5 w-3.5 text-brass" /></Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0 sm:p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Assignment</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Marks</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>File</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead>Late</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={7} className="py-10 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin text-brass" /></TableCell></TableRow>
                ) : submissions.length === 0 ? (
                  <TableRow><TableCell colSpan={7} className="py-12 text-center font-mono text-[12px] text-muted-foreground">No submissions recorded yet.</TableCell></TableRow>
                ) : submissions.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium text-foreground">{s.assignment?.title}</TableCell>
                    <TableCell className="text-muted-foreground">{s.assignment?.subject?.name}</TableCell>
                    <TableCell className="font-mono text-[12px] tabular-nums">{s.marks !== null && s.marks !== undefined ? `${s.marks}/${s.assignment?.totalMarks}` : '—'}</TableCell>
                    <TableCell><Badge variant={s.status === 'GRADED' ? 'success' : 'warning'}>{s.status.replace(/_/g, ' ')}</Badge></TableCell>
                    <TableCell>{s.fileName ? <span className="font-mono text-[11px] text-muted-foreground">{s.fileName}</span> : '—'}</TableCell>
                    <TableCell className="font-mono text-[11.5px] text-muted-foreground tabular-nums">{s.submittedAt ? new Date(s.submittedAt).toLocaleString() : '—'}</TableCell>
                    <TableCell>{s.isLate ? <Badge variant="destructive">Late</Badge> : '—'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <Dialog open={showView} onOpenChange={setShowView}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{viewAssignment?.title}</DialogTitle></DialogHeader>
          {viewAssignment && (
            <div className="space-y-4 text-[13.5px]">
              <div className="grid grid-cols-1 divide-y divide-border rounded-sm border border-border bg-secondary/35 sm:grid-cols-2 sm:divide-y-0">
                <div className="p-3 sm:border-b sm:border-r sm:border-border"><span className="editorial-kicker block text-muted-foreground">Subject</span><span className="mt-1 block font-medium text-foreground">{viewAssignment.subject?.name}</span></div>
                <div className="p-3 sm:border-b sm:border-border"><span className="editorial-kicker block text-muted-foreground">Total marks</span><span className="mt-1 block font-mono font-medium tabular-nums text-foreground">{viewAssignment.totalMarks}</span></div>
                <div className="p-3 sm:border-b sm:border-r sm:border-border"><span className="editorial-kicker block text-muted-foreground">Due date</span><span className="mt-1 block font-mono tabular-nums text-foreground">{new Date(viewAssignment.dueDate).toLocaleDateString()}</span></div>
                <div className="p-3 sm:border-b sm:border-border"><span className="editorial-kicker block text-muted-foreground">Resubmission</span><span className="mt-1 block text-foreground">{viewAssignment.resubmissionAllowed ? 'Allowed' : 'Not allowed'}</span></div>
                <div className="p-3 sm:col-span-2"><span className="editorial-kicker block text-muted-foreground">Late submission</span><span className="mt-1 block text-foreground">{viewAssignment.allowLateSubmission ? `Allowed (${viewAssignment.lateSubmissionDays} days, ${viewAssignment.latePenaltyPercent || 0}% penalty)` : 'Not allowed'}</span></div>
              </div>
              {viewAssignment.description && <div><span className="editorial-kicker text-muted-foreground">Description</span><p className="mt-1.5 whitespace-pre-wrap leading-relaxed text-foreground">{viewAssignment.description}</p></div>}
              {viewAssignment.instructions && <div><span className="editorial-kicker text-muted-foreground">Instructions</span><p className="mt-1.5 whitespace-pre-wrap leading-relaxed text-foreground">{viewAssignment.instructions}</p></div>}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={showSubmit} onOpenChange={setShowSubmit}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Submit assignment</DialogTitle>
            <DialogDescription>Attach a document or compose your written response below.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="space-y-1.5">
              <label className="editorial-kicker text-muted-foreground">Upload file (optional)</label>
              <input
                type="file"
                className="flex w-full rounded-sm border border-input bg-card px-3 py-2 text-[13px] text-foreground file:mr-3 file:rounded-sm file:border file:border-border file:bg-secondary file:px-2.5 file:py-1 file:font-mono file:text-[11px] file:uppercase file:tracking-[0.06em]"
                onChange={(e) => setSubmitFile(e.target.files?.[0] || null)}
              />
              {submitFile && (
                <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                  {submitFile.name} ({(submitFile.size / 1024).toFixed(1)} KB)
                </p>
              )}
            </div>
            <div className="relative">
              <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-border" /></div>
              <span className="editorial-kicker relative mx-auto flex w-fit justify-center bg-card px-2.5 text-muted-foreground">or write response</span>
            </div>
            <div className="space-y-1.5">
              <label className="editorial-kicker text-muted-foreground">Your answer</label>
              <textarea
                className="flex min-h-[150px] w-full rounded-sm border border-input bg-background/60 px-3.5 py-2.5 text-[14px] leading-relaxed text-foreground placeholder:text-muted-foreground/65 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                value={submitContent}
                onChange={(e) => setSubmitContent(e.target.value)}
                placeholder="Write your answer here…"
              />
            </div>
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" onClick={() => { setShowSubmit(false); setSubmitFile(null); }}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={submitting || (!submitContent.trim() && !submitFile)}>
              {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              <span>Submit</span>
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
