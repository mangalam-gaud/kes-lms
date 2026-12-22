import { useState, useEffect } from 'react';
import { Award, ClipboardList, Loader2 } from 'lucide-react';
import { Badge } from '../../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import toast from 'react-hot-toast';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

interface ExamAttempt {
  id: string;
  exam: { title: string; subject: { name: string } };
  status: string;
  score?: number | null;
  totalMarks?: number | null;
  percentage?: number | null;
  passed?: boolean;
  submittedAt?: string;
}

interface AssignmentSubmission {
  id: string;
  marks?: number | null;
  feedback?: string;
  status: string;
  submittedAt?: string;
  assignment: { title: string; totalMarks: number; subject: { name: string } };
}

export default function ResultsPage() {
  const [attempts, setAttempts] = useState<ExamAttempt[]>([]);
  const [submissions, setSubmissions] = useState<AssignmentSubmission[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetch(`${API_BASE}/exams/student/attempts`, { credentials: 'include' }).then((r) => r.json()).catch(() => null),
      fetch(`${API_BASE}/assignments/student/submissions?limit=200`, { credentials: 'include' }).then((r) => r.json()).catch(() => null),
    ])
      .then(([examJson, subJson]) => {
        if (examJson?.success && Array.isArray(examJson.data)) setAttempts(examJson.data);
        if (subJson?.success && Array.isArray(subJson.data)) setSubmissions(subJson.data);
      })
      .catch(() => toast.error('Failed to load results'))
      .finally(() => setLoading(false));
  }, []);

  const evaluatedExams = attempts.filter((a) => a.status === 'EVALUATED');
  const gradedAssignments = submissions.filter((s) => s.status === 'GRADED');
  const avgExamPct =
    evaluatedExams.length > 0
      ? Math.round(
          evaluatedExams.reduce((sum, a) => sum + (a.percentage ?? 0), 0) / evaluatedExams.length
        )
      : null;

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="space-y-1.5 border-b border-foreground/15 pb-5">
        <p className="editorial-kicker flex items-center gap-2 text-brass">
          <span className="inline-block h-px w-5 bg-brass" aria-hidden="true" />
          <span>Academic transcript</span>
        </p>
        <h1 className="font-display text-[30px] font-medium leading-[1.08] tracking-[-0.025em] text-foreground sm:text-[34px]">
          Results
        </h1>
        <p className="text-[13.5px] text-muted-foreground">
          Evaluated examination papers and graded coursework across the current term.
        </p>
      </div>

      <div className="grid divide-y divide-border border-b border-foreground/15 md:grid-cols-3 md:divide-x md:divide-y-0">
        <div className="px-5 py-4">
          <div className="flex items-center justify-between gap-2">
            <span className="editorial-kicker text-muted-foreground">Evaluated exams</span>
            <Award className="h-3.5 w-3.5 text-brass/80" />
          </div>
          <p className="mt-2 font-display text-[32px] font-medium leading-none tabular-nums text-foreground">
            {evaluatedExams.length}
          </p>
        </div>
        <div className="px-5 py-4">
          <div className="flex items-center justify-between gap-2">
            <span className="editorial-kicker text-muted-foreground">Exam average</span>
            <Award className="h-3.5 w-3.5 text-brass/80" />
          </div>
          <p className="mt-2 font-display text-[32px] font-medium leading-none tabular-nums text-primary">
            {avgExamPct !== null ? `${avgExamPct}%` : '—'}
          </p>
        </div>
        <div className="px-5 py-4">
          <div className="flex items-center justify-between gap-2">
            <span className="editorial-kicker text-muted-foreground">Graded coursework</span>
            <ClipboardList className="h-3.5 w-3.5 text-brass/80" />
          </div>
          <p className="mt-2 font-display text-[32px] font-medium leading-none tabular-nums text-pine-600 dark:text-pine-300">
            {gradedAssignments.length}
          </p>
        </div>
      </div>

      <Card>
        <CardHeader className="border-b border-border pb-4">
          <CardTitle>Examination Results</CardTitle>
        </CardHeader>
        <CardContent className="p-0 sm:p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Examination</TableHead>
                <TableHead>Subject</TableHead>
                <TableHead>Score</TableHead>
                <TableHead>Percentage</TableHead>
                <TableHead>Outcome</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={6} className="py-10 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin text-brass" /></TableCell></TableRow>
              ) : evaluatedExams.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="py-10 text-center font-mono text-[12px] text-muted-foreground">No evaluated examinations yet.</TableCell></TableRow>
              ) : (
                evaluatedExams.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="font-medium text-foreground">{a.exam?.title}</TableCell>
                    <TableCell className="text-muted-foreground">{a.exam?.subject?.name}</TableCell>
                    <TableCell className="font-mono text-[12px] tabular-nums">
                      {a.score !== undefined && a.score !== null ? `${a.score}/${a.totalMarks || '—'}` : '—'}
                    </TableCell>
                    <TableCell className="font-mono text-[12px] tabular-nums">
                      {a.percentage !== undefined && a.percentage !== null ? `${a.percentage}%` : '—'}
                    </TableCell>
                    <TableCell>
                      <Badge variant={a.passed ? 'success' : 'destructive'}>{a.passed ? 'Pass' : 'Fail'}</Badge>
                    </TableCell>
                    <TableCell className="font-mono text-[12px] text-muted-foreground tabular-nums">
                      {a.submittedAt ? new Date(a.submittedAt).toLocaleDateString() : '—'}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b border-border pb-4">
          <CardTitle>Graded Assignments</CardTitle>
        </CardHeader>
        <CardContent className="p-0 sm:p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Assignment</TableHead>
                <TableHead>Subject</TableHead>
                <TableHead>Marks</TableHead>
                <TableHead>Feedback</TableHead>
                <TableHead>Submitted</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={5} className="py-10 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin text-brass" /></TableCell></TableRow>
              ) : gradedAssignments.length === 0 ? (
                <TableRow><TableCell colSpan={5} className="py-10 text-center font-mono text-[12px] text-muted-foreground">No graded assignments yet.</TableCell></TableRow>
              ) : (
                gradedAssignments.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium text-foreground">{s.assignment?.title}</TableCell>
                    <TableCell className="text-muted-foreground">{s.assignment?.subject?.name}</TableCell>
                    <TableCell className="font-mono text-[12px] tabular-nums">
                      {s.marks !== undefined && s.marks !== null ? `${s.marks}/${s.assignment?.totalMarks}` : '—'}
                    </TableCell>
                    <TableCell className="max-w-[260px] truncate text-[12.5px] text-muted-foreground">
                      {s.feedback || '—'}
                    </TableCell>
                    <TableCell className="font-mono text-[12px] text-muted-foreground tabular-nums">
                      {s.submittedAt ? new Date(s.submittedAt).toLocaleDateString() : '—'}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
