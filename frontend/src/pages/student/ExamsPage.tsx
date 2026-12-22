import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Card, CardContent } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { Play, Eye, CheckCircle, Clock, AlertTriangle, Loader2, BookOpen } from 'lucide-react';
import toast from 'react-hot-toast';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

interface Exam {
  id: string;
  title: string;
  subject: { id?: string; name: string };
  totalMarks: number;
  durationMinutes: number;
  startDate: string;
  endDate: string;
  status: string;
  description?: string;
  instructions?: string;
  attempt?: { id: string; status: string };
}

interface Attempt {
  id: string;
  examId: string;
  exam: { title: string; subject: { name: string } };
  status: string;
  score?: number;
  totalMarks?: number;
  percentage?: number;
  passed?: boolean;
  submittedAt?: string;
  startedAt?: string;
}

export default function ExamsPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<'available' | 'attempts'>('available');
  const [exams, setExams] = useState<Exam[]>([]);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [viewExam, setViewExam] = useState<Exam | null>(null);
  const [showView, setShowView] = useState(false);
  const [viewAttempt, setViewAttempt] = useState<Attempt | null>(null);
  const [showAttemptView, setShowAttemptView] = useState(false);
  const [subjects, setSubjects] = useState<string[]>([]);
  const [starting, setStarting] = useState<string | null>(null);

  const fetchExams = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/exams/student/exams`, { credentials: 'include' });
      const json = await res.json();
      if (json.success) {
        setExams(json.data);
        const uniqueSubjects = [...new Set(json.data.map((e: Exam) => e.subject?.name).filter(Boolean))] as string[];
        setSubjects(uniqueSubjects);
      }
    } catch { toast.error('Failed to load exams'); } finally { setLoading(false); }
  };

  const fetchAttempts = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/exams/student/attempts`, { credentials: 'include' });
      const json = await res.json();
      if (json.success) setAttempts(json.data);
    } catch { toast.error('Failed to load attempts'); } finally { setLoading(false); }
  };

  useEffect(() => {
    if (tab === 'available') fetchExams();
    else fetchAttempts();
  }, [tab]);

  const handleStartExam = async (exam: Exam) => {
    if (exam.attempt?.status === 'IN_PROGRESS') {
      navigate(`/student/exams/attempt/${exam.id}`);
      return;
    }
    setStarting(exam.id);
    try {
      const res = await fetch(`${API_BASE}/exams/student/exams/${exam.id}/start`, { method: 'POST', credentials: 'include' });
      const json = await res.json();
      if (json.success) {
        toast.success('Exam started');
        navigate(`/student/exams/attempt/${exam.id}`);
      } else toast.error(json.message || 'Failed to start exam');
    } catch { toast.error('Failed to start exam'); } finally { setStarting(null); }
  };

  const canStart = (exam: Exam) => {
    const now = new Date();
    const start = new Date(exam.startDate);
    const end = new Date(exam.endDate);
    return (exam.status === 'PUBLISHED' || exam.status === 'LIVE') && now >= start && now <= end;
  };

  const isCompleted = (exam: Exam) =>
    exam.attempt && ['SUBMITTED', 'AUTO_SUBMITTED', 'EVALUATED'].includes(exam.attempt.status);

  const isMissed = (exam: Exam) => {
    const now = new Date();
    const end = new Date(exam.endDate);
    return now > end && !exam.attempt;
  };

  const isPending = (exam: Exam) => {
    const now = new Date();
    const start = new Date(exam.startDate);
    const end = new Date(exam.endDate);
    return now >= start && now <= end && !exam.attempt;
  };

  const analytics = {
    available: exams.length,
    completed: exams.filter(e => isCompleted(e)).length,
    pending: exams.filter(e => isPending(e)).length,
    missed: exams.filter(e => isMissed(e)).length,
  };

  const filteredExams = exams.filter(e => {
    const matchSearch = e.title.toLowerCase().includes(search.toLowerCase());
    const matchSubject = subjectFilter === 'all' || e.subject?.name === subjectFilter;
    return matchSearch && matchSubject;
  });

  const getStatusBadge = (status: string) => {
    const variant: 'success' | 'warning' | 'destructive' | 'secondary' | 'default' =
      status === 'LIVE'
        ? 'success'
        : status === 'PUBLISHED'
        ? 'default'
        : status === 'UPCOMING'
        ? 'warning'
        : status === 'CANCELLED'
        ? 'destructive'
        : 'secondary';
    return <Badge variant={variant}>{status}</Badge>;
  };

  const getAttemptStatusBadge = (status: string, passed?: boolean) => {
    const variant: 'success' | 'warning' | 'destructive' | 'secondary' | 'default' =
      status === 'SUBMITTED'
        ? 'success'
        : status === 'IN_PROGRESS'
        ? 'default'
        : status === 'AUTO_SUBMITTED'
        ? 'warning'
        : status === 'EVALUATED'
        ? passed
          ? 'success'
          : 'destructive'
        : 'secondary';
    const label = status === 'EVALUATED' ? (passed ? 'PASS' : 'FAIL') : status.replace(/_/g, ' ');
    return <Badge variant={variant}>{label}</Badge>;
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col gap-4 border-b border-foreground/15 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="editorial-kicker flex items-center gap-2 text-brass">
            <span className="inline-block h-px w-5 bg-brass" aria-hidden="true" />
            <span>Assessment hall</span>
          </p>
          <h1 className="font-display text-[30px] font-medium leading-[1.08] tracking-[-0.025em] text-foreground sm:text-[34px]">
            Examinations
          </h1>
          <p className="text-[13.5px] text-muted-foreground">
            Scheduled papers, active examination windows, and past attempt records.
          </p>
        </div>
        <div className="flex w-fit shrink-0 divide-x divide-border rounded-sm border border-border bg-secondary/40">
          <button
            type="button"
            onClick={() => setTab('available')}
            className={`px-3.5 py-2 text-[12.5px] font-medium transition-colors ${
              tab === 'available'
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
            }`}
          >
            Available Exams
          </button>
          <button
            type="button"
            onClick={() => setTab('attempts')}
            className={`px-3.5 py-2 text-[12.5px] font-medium transition-colors ${
              tab === 'attempts'
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
            }`}
          >
            My Attempts
          </button>
        </div>
      </div>

      {tab === 'available' && (
        <>
          <div className="grid divide-y divide-border border-b border-foreground/15 sm:grid-cols-2 sm:divide-y-0 md:grid-cols-4 md:divide-x">
            {[
              { label: 'Available exams', value: analytics.available, icon: BookOpen, tone: 'text-foreground' },
              { label: 'Completed', value: analytics.completed, icon: CheckCircle, tone: 'text-pine-600 dark:text-pine-300' },
              { label: 'Pending', value: analytics.pending, icon: Clock, tone: analytics.pending > 0 ? 'text-brass-600 dark:text-brass-300' : 'text-foreground' },
              { label: 'Missed', value: analytics.missed, icon: AlertTriangle, tone: analytics.missed > 0 ? 'text-oxblood-600 dark:text-oxblood-300' : 'text-foreground' },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className={`px-5 py-4 ${idx % 2 === 1 ? 'sm:border-l sm:border-border md:border-l-0' : ''} ${idx >= 2 ? 'sm:border-t sm:border-border md:border-t-0' : ''}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="editorial-kicker text-muted-foreground">{item.label}</span>
                    <Icon className="h-3.5 w-3.5 shrink-0 text-brass/80" />
                  </div>
                  <p className={`mt-2 font-display text-[32px] font-medium leading-none tabular-nums ${item.tone}`}>
                    {item.value}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:gap-4">
            <div className="w-full sm:flex-1">
              <Input placeholder="Search by exam title…" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <div className="w-full sm:w-52">
              <Select value={subjectFilter} onValueChange={setSubjectFilter}>
                <SelectTrigger><SelectValue placeholder="All Subjects" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Subjects</SelectItem>
                  {subjects.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          <Card>
            <CardContent className="p-0 sm:p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Subject</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Total Marks</TableHead>
                    <TableHead>Start Date</TableHead>
                    <TableHead>End Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow><TableCell colSpan={8} className="py-10 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin text-brass" /></TableCell></TableRow>
                  ) : filteredExams.length === 0 ? (
                    <TableRow><TableCell colSpan={8} className="py-12 text-center font-mono text-[12px] text-muted-foreground">No exams scheduled yet. Upcoming assessments will appear here.</TableCell></TableRow>
                  ) : filteredExams.map(exam => (
                    <TableRow key={exam.id}>
                      <TableCell className="font-medium text-foreground">{exam.title}</TableCell>
                      <TableCell className="text-muted-foreground">{exam.subject?.name}</TableCell>
                      <TableCell className="font-mono text-[12px] tabular-nums">{exam.durationMinutes} min</TableCell>
                      <TableCell className="font-mono text-[12px] tabular-nums">{exam.totalMarks}</TableCell>
                      <TableCell className="font-mono text-[12px] text-muted-foreground tabular-nums">{new Date(exam.startDate).toLocaleDateString()}</TableCell>
                      <TableCell className="font-mono text-[12px] text-muted-foreground tabular-nums">{new Date(exam.endDate).toLocaleDateString()}</TableCell>
                      <TableCell>{getStatusBadge(exam.status)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1.5">
                          {canStart(exam) && (
                            <Button variant="default" size="sm" disabled={starting === exam.id} onClick={() => handleStartExam(exam)}>
                              {starting === exam.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
                              <span>{exam.attempt?.status === 'IN_PROGRESS' ? 'Resume' : 'Begin'}</span>
                            </Button>
                          )}
                          <Button variant="ghost" size="sm" aria-label={`Inspect ${exam.title}`} onClick={() => { setViewExam(exam); setShowView(true); }}><Eye className="h-3.5 w-3.5" /></Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </>
      )}

      {tab === 'attempts' && (
        <Card>
          <CardContent className="p-0 sm:p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Exam Title</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Score</TableHead>
                  <TableHead>Percentage</TableHead>
                  <TableHead>Submitted At</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={7} className="py-10 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin text-brass" /></TableCell></TableRow>
                ) : attempts.length === 0 ? (
                  <TableRow><TableCell colSpan={7} className="py-12 text-center font-mono text-[12px] text-muted-foreground">No examination attempts recorded yet.</TableCell></TableRow>
                ) : attempts.map(attempt => (
                  <TableRow key={attempt.id}>
                    <TableCell className="font-medium text-foreground">{attempt.exam?.title}</TableCell>
                    <TableCell className="text-muted-foreground">{attempt.exam?.subject?.name}</TableCell>
                    <TableCell>{getAttemptStatusBadge(attempt.status, attempt.passed)}</TableCell>
                    <TableCell className="font-mono text-[12px] tabular-nums">{attempt.score !== undefined && attempt.score !== null ? `${attempt.score}/${attempt.totalMarks || '—'}` : '—'}</TableCell>
                    <TableCell className="font-mono text-[12px] tabular-nums">{attempt.percentage !== undefined && attempt.percentage !== null ? `${attempt.percentage}%` : '—'}</TableCell>
                    <TableCell className="font-mono text-[11.5px] text-muted-foreground tabular-nums">{attempt.submittedAt ? new Date(attempt.submittedAt).toLocaleString() : '—'}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1.5">
                        {attempt.status === 'IN_PROGRESS' && (
                          <Button variant="default" size="sm" onClick={() => navigate(`/student/exams/attempt/${attempt.examId}`)}>
                            <Play className="h-3.5 w-3.5" />
                            <span>Continue</span>
                          </Button>
                        )}
                        <Button variant="ghost" size="sm" aria-label={`View ${attempt.exam?.title}`} onClick={() => { setViewAttempt(attempt); setShowAttemptView(true); }}><Eye className="h-3.5 w-3.5" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <Dialog open={showView} onOpenChange={setShowView}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{viewExam?.title}</DialogTitle></DialogHeader>
          {viewExam && (
            <div className="space-y-4 text-[13.5px]">
              <div className="grid grid-cols-1 divide-y divide-border rounded-sm border border-border bg-secondary/35 sm:grid-cols-2 sm:divide-y-0">
                <div className="p-3 sm:border-b sm:border-r sm:border-border"><span className="editorial-kicker block text-muted-foreground">Subject</span><span className="mt-1 block font-medium text-foreground">{viewExam.subject?.name}</span></div>
                <div className="p-3 sm:border-b sm:border-border"><span className="editorial-kicker block text-muted-foreground">Total marks</span><span className="mt-1 block font-mono tabular-nums text-foreground">{viewExam.totalMarks}</span></div>
                <div className="p-3 sm:border-b sm:border-r sm:border-border"><span className="editorial-kicker block text-muted-foreground">Duration</span><span className="mt-1 block font-mono tabular-nums text-foreground">{viewExam.durationMinutes} min</span></div>
                <div className="p-3 sm:border-b sm:border-border"><span className="editorial-kicker block text-muted-foreground">Status</span><div className="mt-1">{getStatusBadge(viewExam.status)}</div></div>
                <div className="p-3 sm:border-r sm:border-border"><span className="editorial-kicker block text-muted-foreground">Opens</span><span className="mt-1 block font-mono text-[12px] tabular-nums text-foreground">{new Date(viewExam.startDate).toLocaleString()}</span></div>
                <div className="p-3"><span className="editorial-kicker block text-muted-foreground">Closes</span><span className="mt-1 block font-mono text-[12px] tabular-nums text-foreground">{new Date(viewExam.endDate).toLocaleString()}</span></div>
              </div>
              {viewExam.description && <div><span className="editorial-kicker text-muted-foreground">Description</span><p className="mt-1.5 whitespace-pre-wrap leading-relaxed text-foreground">{viewExam.description}</p></div>}
              {viewExam.instructions && <div><span className="editorial-kicker text-muted-foreground">Instructions</span><p className="mt-1.5 whitespace-pre-wrap leading-relaxed text-foreground">{viewExam.instructions}</p></div>}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={showAttemptView} onOpenChange={setShowAttemptView}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Attempt Details</DialogTitle></DialogHeader>
          {viewAttempt && (
            <div className="grid grid-cols-1 divide-y divide-border rounded-sm border border-border bg-secondary/35 text-[13.5px] sm:grid-cols-2 sm:divide-y-0">
              <div className="p-3 sm:border-b sm:border-r sm:border-border"><span className="editorial-kicker block text-muted-foreground">Exam</span><span className="mt-1 block font-medium text-foreground">{viewAttempt.exam?.title}</span></div>
              <div className="p-3 sm:border-b sm:border-border"><span className="editorial-kicker block text-muted-foreground">Status</span><div className="mt-1">{getAttemptStatusBadge(viewAttempt.status, viewAttempt.passed)}</div></div>
              {viewAttempt.score !== undefined && viewAttempt.score !== null && <div className="p-3 sm:border-b sm:border-r sm:border-border"><span className="editorial-kicker block text-muted-foreground">Score</span><span className="mt-1 block font-mono tabular-nums text-foreground">{viewAttempt.score}/{viewAttempt.totalMarks || '—'}</span></div>}
              {viewAttempt.percentage !== undefined && viewAttempt.percentage !== null && <div className="p-3 sm:border-b sm:border-border"><span className="editorial-kicker block text-muted-foreground">Percentage</span><span className="mt-1 block font-mono tabular-nums text-foreground">{viewAttempt.percentage}%</span></div>}
              <div className="p-3 sm:col-span-2"><span className="editorial-kicker block text-muted-foreground">Submitted</span><span className="mt-1 block font-mono text-[12px] tabular-nums text-foreground">{viewAttempt.submittedAt ? new Date(viewAttempt.submittedAt).toLocaleString() : 'Not submitted'}</span></div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
