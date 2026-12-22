import { useState, useEffect } from 'react';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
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
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-bold sm:text-2xl">Assignments</h1>
        <div className="flex flex-wrap gap-2">
          <Button variant={tab === 'assignments' ? 'default' : 'outline'} size="sm" onClick={() => setTab('assignments')}>Assignments</Button>
          <Button variant={tab === 'submissions' ? 'default' : 'outline'} size="sm" onClick={() => setTab('submissions')}>My Submissions</Button>
        </div>
      </div>

      {analytics && (
        <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-4 md:grid-cols-4">
          <Card><CardHeader className="p-3 pb-1 sm:p-4 sm:pb-1"><CardTitle className="text-xs font-normal text-muted-foreground">Total</CardTitle></CardHeader><CardContent className="p-3 pt-0 sm:p-4 sm:pt-0"><p className="text-xl sm:text-2xl font-medium tabular-nums">{analytics.total}</p></CardContent></Card>
          <Card><CardHeader className="p-3 pb-1 sm:p-4 sm:pb-1"><CardTitle className="text-xs font-normal text-muted-foreground">Submitted</CardTitle></CardHeader><CardContent className="p-3 pt-0 sm:p-4 sm:pt-0"><p className="text-xl sm:text-2xl font-medium tabular-nums">{analytics.submitted}</p></CardContent></Card>
          <Card><CardHeader className="p-3 pb-1 sm:p-4 sm:pb-1"><CardTitle className="text-xs font-normal text-muted-foreground">Graded</CardTitle></CardHeader><CardContent className="p-3 pt-0 sm:p-4 sm:pt-0"><p className="text-xl sm:text-2xl font-medium tabular-nums">{analytics.graded}</p></CardContent></Card>
          <Card><CardHeader className="p-3 pb-1 sm:p-4 sm:pb-1"><CardTitle className="text-xs font-normal text-muted-foreground">Pending</CardTitle></CardHeader><CardContent className="p-3 pt-0 sm:p-4 sm:pt-0"><p className="text-xl sm:text-2xl font-medium tabular-nums">{analytics.pending}</p></CardContent></Card>
        </div>
      )}

      {tab === 'assignments' ? (
        <Card>
          <CardContent className="p-0">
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
                  <TableRow><TableCell colSpan={6} className="text-center py-8"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></TableCell></TableRow>
                ) : assignments.length === 0 ? (
                  <TableRow><TableCell colSpan={6} className="text-center py-10 text-muted-foreground">No assignments published yet. New coursework from your faculty will appear here.</TableCell></TableRow>
                ) : assignments.map((a: any) => (
                  <TableRow key={a.id}>
                    <TableCell className="font-medium">{a.title}</TableCell>
                    <TableCell>{a.subject?.name}</TableCell>
                    <TableCell>{new Date(a.dueDate).toLocaleDateString()}</TableCell>
                    <TableCell>{a.totalMarks}</TableCell>
                    <TableCell>
                      {a.submissions?.[0] ? (
                        <Badge className={a.submissions[0].status === 'GRADED' ? 'bg-pine-600/10 text-pine-700 dark:bg-pine-400/15 dark:text-pine-300 border border-pine-600/25 dark:border-pine-400/30' : a.submissions[0].status === 'SUBMITTED' || a.submissions[0].status === 'LATE_SUBMITTED' ? 'bg-harbour-500/10 text-harbour-600 dark:bg-harbour-400/15 dark:text-harbour-300 border border-harbour-500/25 dark:border-harbour-400/30' : 'bg-secondary text-muted-foreground border border-border'}>{a.submissions[0].status}</Badge>
                      ) : (
                        <Badge className="bg-secondary text-muted-foreground border border-border">Not Submitted</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => { setViewAssignment(a); setShowView(true); }}><Eye className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="sm" onClick={() => { setSubmitAssignmentId(a.id); setSubmitContent(''); setShowSubmit(true); }}><Upload className="h-4 w-4" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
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
                  <TableRow><TableCell colSpan={7} className="text-center py-8"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></TableCell></TableRow>
                ) : submissions.length === 0 ? (
                  <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No submissions</TableCell></TableRow>
                ) : submissions.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium">{s.assignment?.title}</TableCell>
                    <TableCell>{s.assignment?.subject?.name}</TableCell>
                    <TableCell>{s.marks !== null && s.marks !== undefined ? `${s.marks}/${s.assignment?.totalMarks}` : '-'}</TableCell>
                    <TableCell><Badge className={s.status === 'GRADED' ? 'bg-pine-600/10 text-pine-700 dark:bg-pine-400/15 dark:text-pine-300 border border-pine-600/25 dark:border-pine-400/30' : 'bg-harbour-500/10 text-harbour-600 dark:bg-harbour-400/15 dark:text-harbour-300 border border-harbour-500/25 dark:border-harbour-400/30'}>{s.status}</Badge></TableCell>
                    <TableCell>{s.fileName ? <span className="text-xs text-muted-foreground">{s.fileName}</span> : '-'}</TableCell>
                    <TableCell>{s.submittedAt ? new Date(s.submittedAt).toLocaleString() : '-'}</TableCell>
                    <TableCell>{s.isLate ? <Badge className="bg-brass-500/15 text-brass-600 dark:bg-brass-400/15 dark:text-brass-300 border border-brass-500/25 dark:border-brass-400/30">Late</Badge> : '-'}</TableCell>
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
            <div className="grid gap-3 text-sm">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div><span className="font-medium">Subject:</span> {viewAssignment.subject?.name}</div>
                <div><span className="font-medium">Total Marks:</span> {viewAssignment.totalMarks}</div>
                <div><span className="font-medium">Due Date:</span> {new Date(viewAssignment.dueDate).toLocaleDateString()}</div>
                <div><span className="font-medium">Late Submission:</span> {viewAssignment.allowLateSubmission ? `Allowed (${viewAssignment.lateSubmissionDays} days, ${viewAssignment.latePenaltyPercent || 0}% penalty)` : 'Not allowed'}</div>
                <div><span className="font-medium">Resubmission:</span> {viewAssignment.resubmissionAllowed ? 'Allowed' : 'Not allowed'}</div>
              </div>
              {viewAssignment.description && <div><span className="font-medium">Description:</span><p className="mt-1 whitespace-pre-wrap">{viewAssignment.description}</p></div>}
              {viewAssignment.instructions && <div><span className="font-medium">Instructions:</span><p className="mt-1 whitespace-pre-wrap">{viewAssignment.instructions}</p></div>}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={showSubmit} onOpenChange={setShowSubmit}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Submit Assignment</DialogTitle><DialogDescription>Enter your response or upload a file</DialogDescription></DialogHeader>
          <div className="grid gap-4">
            <div>
              <label className="text-sm font-medium">Upload File (optional)</label>
              <input type="file" className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm mt-1" onChange={(e) => setSubmitFile(e.target.files?.[0] || null)} />
              {submitFile && <p className="text-xs text-muted-foreground mt-1">{submitFile.name} ({(submitFile.size / 1024).toFixed(1)} KB)</p>}
            </div>
            <div className="relative">
              <div className="absolute inset-0 flex items-center"><span className="w-full border-t" /></div>
              <span className="relative flex justify-center text-xs text-muted-foreground bg-popover px-2">or type your answer</span>
            </div>
            <div>
              <label className="text-sm font-medium">Your Answer</label>
              <textarea className="flex min-h-[150px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm mt-1" value={submitContent} onChange={(e) => setSubmitContent(e.target.value)} placeholder="Type your answer here..." />
            </div>
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" onClick={() => { setShowSubmit(false); setSubmitFile(null); }}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={submitting || (!submitContent.trim() && !submitFile)}>{submitting ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}Submit</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
