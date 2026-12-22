import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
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
    const colors: Record<string, string> = {
      PUBLISHED: 'bg-harbour-500/10 text-harbour-600 dark:bg-harbour-400/15 dark:text-harbour-300 border border-harbour-500/25 dark:border-harbour-400/30',
      LIVE: 'bg-pine-600/10 text-pine-700 dark:bg-pine-400/15 dark:text-pine-300 border border-pine-600/25 dark:border-pine-400/30',
      UPCOMING: 'bg-brass-500/15 text-brass-600 dark:bg-brass-400/15 dark:text-brass-300 border border-brass-500/25 dark:border-brass-400/30',
      COMPLETED: 'bg-secondary text-muted-foreground border border-border',
      CANCELLED: 'bg-oxblood-500/10 text-oxblood-600 dark:bg-oxblood-400/15 dark:text-oxblood-300 border border-oxblood-500/25 dark:border-oxblood-400/30',
    };
    return <Badge className={colors[status] || 'bg-secondary text-muted-foreground border border-border'}>{status}</Badge>;
  };

  const getAttemptStatusBadge = (status: string, passed?: boolean) => {
    const colors: Record<string, string> = {
      NOT_STARTED: 'bg-secondary text-muted-foreground border border-border',
      IN_PROGRESS: 'bg-harbour-500/10 text-harbour-600 dark:bg-harbour-400/15 dark:text-harbour-300 border border-harbour-500/25 dark:border-harbour-400/30',
      SUBMITTED: 'bg-pine-600/10 text-pine-700 dark:bg-pine-400/15 dark:text-pine-300 border border-pine-600/25 dark:border-pine-400/30',
      AUTO_SUBMITTED: 'bg-brass-500/15 text-brass-600 dark:bg-brass-400/15 dark:text-brass-300 border border-brass-500/25 dark:border-brass-400/30',
      EVALUATED: passed ? 'bg-pine-600/10 text-pine-700 dark:bg-pine-400/15 dark:text-pine-300 border border-pine-600/25 dark:border-pine-400/30' : 'bg-oxblood-500/10 text-oxblood-600 dark:bg-oxblood-400/15 dark:text-oxblood-300 border border-oxblood-500/25 dark:border-oxblood-400/30',
    };
    const label = status === 'EVALUATED' ? (passed ? 'PASS' : 'FAIL') : status;
    return <Badge className={colors[status] || 'bg-secondary text-muted-foreground border border-border'}>{label}</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-bold sm:text-2xl">Examinations</h1>
        <div className="flex flex-wrap gap-2">
          <Button variant={tab === 'available' ? 'default' : 'outline'} size="sm" onClick={() => setTab('available')}>Available Exams</Button>
          <Button variant={tab === 'attempts' ? 'default' : 'outline'} size="sm" onClick={() => setTab('attempts')}>My Attempts</Button>
        </div>
      </div>

      {tab === 'available' && (
        <>
          <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-4 md:grid-cols-4">
            <Card><CardHeader className="p-3 pb-1 sm:p-4 sm:pb-1"><CardTitle className="text-xs font-normal text-muted-foreground flex items-center gap-2"><BookOpen className="h-3.5 w-3.5 shrink-0" />Available Exams</CardTitle></CardHeader><CardContent className="p-3 pt-0 sm:p-4 sm:pt-0"><p className="text-xl sm:text-2xl font-medium tabular-nums">{analytics.available}</p></CardContent></Card>
            <Card><CardHeader className="p-3 pb-1 sm:p-4 sm:pb-1"><CardTitle className="text-xs font-normal text-muted-foreground flex items-center gap-2"><CheckCircle className="h-3.5 w-3.5 shrink-0" />Completed</CardTitle></CardHeader><CardContent className="p-3 pt-0 sm:p-4 sm:pt-0"><p className="text-xl sm:text-2xl font-medium tabular-nums">{analytics.completed}</p></CardContent></Card>
            <Card><CardHeader className="p-3 pb-1 sm:p-4 sm:pb-1"><CardTitle className="text-xs font-normal text-muted-foreground flex items-center gap-2"><Clock className="h-3.5 w-3.5 shrink-0" />Pending</CardTitle></CardHeader><CardContent className="p-3 pt-0 sm:p-4 sm:pt-0"><p className="text-xl sm:text-2xl font-medium tabular-nums">{analytics.pending}</p></CardContent></Card>
            <Card><CardHeader className="p-3 pb-1 sm:p-4 sm:pb-1"><CardTitle className="text-xs font-normal text-muted-foreground flex items-center gap-2"><AlertTriangle className="h-3.5 w-3.5 shrink-0" />Missed</CardTitle></CardHeader><CardContent className="p-3 pt-0 sm:p-4 sm:pt-0"><p className="text-xl sm:text-2xl font-medium tabular-nums">{analytics.missed}</p></CardContent></Card>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:gap-4">
            <div className="w-full sm:flex-1">
              <Input placeholder="Search by title..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <div className="w-full sm:w-48">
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
            <CardContent className="p-0">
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
                    <TableRow><TableCell colSpan={8} className="text-center py-8"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></TableCell></TableRow>
                  ) : filteredExams.length === 0 ? (
                    <TableRow><TableCell colSpan={8} className="text-center py-10 text-muted-foreground">No exams scheduled yet. Upcoming assessments will appear here.</TableCell></TableRow>
                  ) : filteredExams.map(exam => (
                    <TableRow key={exam.id}>
                      <TableCell className="font-medium">{exam.title}</TableCell>
                      <TableCell>{exam.subject?.name}</TableCell>
                      <TableCell>{exam.durationMinutes} min</TableCell>
                      <TableCell>{exam.totalMarks}</TableCell>
                      <TableCell>{new Date(exam.startDate).toLocaleDateString()}</TableCell>
                      <TableCell>{new Date(exam.endDate).toLocaleDateString()}</TableCell>
                      <TableCell>{getStatusBadge(exam.status)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          {canStart(exam) && (
                            <Button variant="default" size="sm" disabled={starting === exam.id} onClick={() => handleStartExam(exam)}>
                              {starting === exam.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                            </Button>
                          )}
                          <Button variant="ghost" size="sm" onClick={() => { setViewExam(exam); setShowView(true); }}><Eye className="h-4 w-4" /></Button>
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
          <CardContent className="p-0">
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
                  <TableRow><TableCell colSpan={7} className="text-center py-8"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></TableCell></TableRow>
                ) : attempts.length === 0 ? (
                  <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No attempts yet</TableCell></TableRow>
                ) : attempts.map(attempt => (
                  <TableRow key={attempt.id}>
                    <TableCell className="font-medium">{attempt.exam?.title}</TableCell>
                    <TableCell>{attempt.exam?.subject?.name}</TableCell>
                    <TableCell>{getAttemptStatusBadge(attempt.status, attempt.passed)}</TableCell>
                    <TableCell>{attempt.score !== undefined && attempt.score !== null ? `${attempt.score}/${attempt.totalMarks || '-'}` : '-'}</TableCell>
                    <TableCell>{attempt.percentage !== undefined && attempt.percentage !== null ? `${attempt.percentage}%` : '-'}</TableCell>
                    <TableCell>{attempt.submittedAt ? new Date(attempt.submittedAt).toLocaleString() : '-'}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        {attempt.status === 'IN_PROGRESS' && (
                          <Button variant="default" size="sm" onClick={() => navigate(`/student/exams/attempt/${attempt.examId}`)}>
                            <Play className="h-4 w-4 mr-1" />Continue
                          </Button>
                        )}
                        <Button variant="ghost" size="sm" onClick={() => { setViewAttempt(attempt); setShowAttemptView(true); }}><Eye className="h-4 w-4" /></Button>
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
            <div className="grid gap-3 text-sm">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div><span className="font-medium">Subject:</span> {viewExam.subject?.name}</div>
                <div><span className="font-medium">Total Marks:</span> {viewExam.totalMarks}</div>
                <div><span className="font-medium">Duration:</span> {viewExam.durationMinutes} minutes</div>
                <div><span className="font-medium">Start:</span> {new Date(viewExam.startDate).toLocaleString()}</div>
                <div><span className="font-medium">End:</span> {new Date(viewExam.endDate).toLocaleString()}</div>
                <div><span className="font-medium">Status:</span> {getStatusBadge(viewExam.status)}</div>
              </div>
              {viewExam.description && <div><span className="font-medium">Description:</span><p className="mt-1 whitespace-pre-wrap">{viewExam.description}</p></div>}
              {viewExam.instructions && <div><span className="font-medium">Instructions:</span><p className="mt-1 whitespace-pre-wrap">{viewExam.instructions}</p></div>}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={showAttemptView} onOpenChange={setShowAttemptView}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Attempt Details</DialogTitle></DialogHeader>
          {viewAttempt && (
            <div className="grid gap-3 text-sm">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div><span className="font-medium">Exam:</span> {viewAttempt.exam?.title}</div>
                <div><span className="font-medium">Status:</span> {getAttemptStatusBadge(viewAttempt.status, viewAttempt.passed)}</div>
                {viewAttempt.score !== undefined && viewAttempt.score !== null && <div><span className="font-medium">Score:</span> {viewAttempt.score}/{viewAttempt.totalMarks || '-'}</div>}
                {viewAttempt.percentage !== undefined && viewAttempt.percentage !== null && <div><span className="font-medium">Percentage:</span> {viewAttempt.percentage}%</div>}
                <div><span className="font-medium">Submitted:</span> {viewAttempt.submittedAt ? new Date(viewAttempt.submittedAt).toLocaleString() : 'Not submitted'}</div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
