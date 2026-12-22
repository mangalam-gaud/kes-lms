import { useState, useEffect } from 'react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { Badge } from '../../components/ui/badge';
import { Card, CardContent } from '../../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '../../components/ui/table';
import { Plus, Eye, Loader2, Pencil, Trash2, CheckCircle, ListTodo, FileText, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { DashboardHero } from '@/components/dashboard/DashboardPrimitives';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

const typeVariants: Record<string, 'default' | 'success' | 'warning' | 'destructive'> = {
  MCQ: 'default',
  TRUE_FALSE: 'success',
  SHORT_ANSWER: 'warning',
  LONG_ANSWER: 'destructive',
};

const difficultyVariants: Record<string, 'success' | 'warning' | 'destructive'> = {
  EASY: 'success',
  MEDIUM: 'warning',
  HARD: 'destructive',
};

const examStatusVariants: Record<string, 'secondary' | 'success' | 'default' | 'destructive'> = {
  DRAFT: 'secondary',
  PUBLISHED: 'success',
  LIVE: 'default',
  COMPLETED: 'success',
  ARCHIVED: 'destructive',
};

const attemptStatusVariants: Record<string, 'default' | 'warning' | 'success'> = {
  SUBMITTED: 'default',
  IN_PROGRESS: 'warning',
  AUTO_SUBMITTED: 'warning',
  EVALUATED: 'success',
};

function normalizeQuestions(arr: any[]) {
  return (arr || []).map((q: any) => ({ ...q, type: q.type || q.questionType }));
}

async function fetchApi(path: string, options?: RequestInit) {
  const res = await fetch(`${API_BASE}${path}`, { credentials: 'include', headers: { 'Content-Type': 'application/json', ...options?.headers }, ...options });
  const json = await res.json();
  if (!json.success && !res.ok) throw new Error(json.error || 'Request failed');
  return json;
}

export default function ExamsPage() {
  const [activeTab, setActiveTab] = useState<'questions' | 'exams'>('questions');

  // Question Bank state
  const [questions, setQuestions] = useState<any[]>([]);
  const [qLoading, setQLoading] = useState(true);
  const [qSearch, setQSearch] = useState('');
  const [qTypeFilter, setQTypeFilter] = useState('ALL');
  const [qDiffFilter, setQDiffFilter] = useState('ALL');
  const [qPage, setQPage] = useState(1);
  const [qPageSize, setQPageSize] = useState(20);
  const [qTotal, setQTotal] = useState(0);
  const [showQForm, setShowQForm] = useState(false);
  const [editQId, setEditQId] = useState<string | null>(null);
  const [qForm, setQForm] = useState<Record<string, string>>({});
  const [qSaving, setQSaving] = useState(false);
  const [viewQ, setViewQ] = useState<any>(null);
  const [showViewQ, setShowViewQ] = useState(false);

  // Exams state
  const [exams, setExams] = useState<any[]>([]);
  const [eLoading, setELoading] = useState(true);
  const [eSearch, setESearch] = useState('');
  const [eStatusFilter, setEStatusFilter] = useState('ALL');
  const [ePage, setEPage] = useState(1);
  const [ePageSize, setEPageSize] = useState(20);
  const [eTotal, setETotal] = useState(0);
  const [analytics, setAnalytics] = useState<any>(null);
  const [showEForm, setShowEForm] = useState(false);
  const [editEId, setEditEId] = useState<string | null>(null);
  const [eForm, setEForm] = useState<Record<string, string>>({});
  const [eSaving, setESaving] = useState(false);
  const [viewExam, setViewExam] = useState<any>(null);
  const [showViewExam, setShowViewExam] = useState(false);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);

  // Manage Questions state
  const [manageExamId, setManageExamId] = useState<string | null>(null);
  const [showManageQ, setShowManageQ] = useState(false);
  const [bankQuestions, setBankQuestions] = useState<any[]>([]);
  const [bankQLoading, setBankQLoading] = useState(false);
  const [selectedQIds, setSelectedQIds] = useState<Set<string>>(new Set());
  const [examQuestions, setExamQuestions] = useState<any[]>([]);
  const [manageQSaving, setManageQSaving] = useState(false);

  // Attempts state
  const [showAttempts, setShowAttempts] = useState(false);
  const [attempts, setAttempts] = useState<any[]>([]);
  const [attemptsLoading, setAttemptsLoading] = useState(false);

  // Grading state
  const [showGrading, setShowGrading] = useState(false);
  const [gradingAttempt, setGradingAttempt] = useState<any>(null);
  const [gradingLoading, setGradingLoading] = useState(false);
  const [gradeInputs, setGradeInputs] = useState<Record<string, { marksObtained: number; feedback: string }>>({});

  // ============== Question Bank ==============
  const fetchQuestions = async () => {
    setQLoading(true);
    try {
      const sp = new URLSearchParams({
        search: qSearch, questionType: qTypeFilter, difficulty: qDiffFilter,
        page: String(qPage), limit: String(qPageSize),
      });
      const json = await fetchApi(`/exams/teacher/questions?${sp}`);
      if (json.success) { setQuestions(normalizeQuestions(json.data)); setQTotal(json.pagination?.total || json.data?.length || 0); }
    } catch { toast.error('Failed to load questions'); } finally { setQLoading(false); }
  };

  const fetchBankQuestions = async (subjectId?: string) => {
    setBankQLoading(true);
    try {
      const sp = new URLSearchParams({ limit: '200' });
      if (subjectId) sp.set('subjectId', subjectId);
      const json = await fetchApi(`/exams/teacher/questions?${sp}`);
      if (json.success) setBankQuestions(normalizeQuestions(json.data));
    } catch { toast.error('Failed to load question bank'); } finally { setBankQLoading(false); }
  };

  const fetchExamQuestions = async (examId: string) => {
    try {
      const json = await fetchApi(`/exams/teacher/exams/${examId}`);
      if (json.success) {
        const questions = normalizeQuestions(json.data?.questions || []);
        setExamQuestions(questions);
        setSelectedQIds(new Set(questions.map((q: any) => q.id || q.questionId)));
      }
    } catch { toast.error('Failed to load exam questions'); }
  };

  const handleSaveQ = async () => {
    setQSaving(true);
    try {
      const method = editQId ? 'PUT' : 'POST';
      const url = editQId ? `/exams/teacher/questions/${editQId}` : '/exams/teacher/questions';
      const body: any = {
        questionText: qForm.questionText, questionType: qForm.type, difficulty: qForm.difficulty,
        marks: Number(qForm.marks), correctAnswer: qForm.correctAnswer, explanation: qForm.explanation,
        tags: qForm.tags, subjectId: qForm.subjectId,
      };
      if (!editQId) {
        const user = JSON.parse(localStorage.getItem('user') || '{}');
        body.teacherId = user.id;
      }
      if (qForm.type === 'MCQ' && qForm.options) body.options = (() => { try { return JSON.parse(qForm.options); } catch { return qForm.options; } })();
      if (qForm.type !== 'MCQ' && qForm.type !== 'TRUE_FALSE') delete body.correctAnswer;
      await fetchApi(url, { method, body: JSON.stringify(body) });
      toast.success(editQId ? 'Question updated' : 'Question created');
      setShowQForm(false);
      fetchQuestions();
    } catch (e: any) { toast.error(e.message || 'Save failed'); } finally { setQSaving(false); }
  };

  const handleDeleteQ = async (id: string) => {
    if (!confirm('Delete this question?')) return;
    try {
      await fetchApi(`/exams/teacher/questions/${id}`, { method: 'DELETE' });
      toast.success('Question deleted');
      fetchQuestions();
    } catch { toast.error('Delete failed'); }
  };

  const openQForm = (q?: any) => {
    if (q) {
      setEditQId(q.id);
      setQForm({
        questionText: q.questionText || '', type: q.questionType || q.type || 'MCQ', difficulty: q.difficulty || 'EASY',
        subjectId: q.subjectId || q.subject?.id || '', marks: String(q.marks || 5), options: q.options ? JSON.stringify(q.options) : '', correctAnswer: q.correctAnswer || '',
        explanation: q.explanation || '', tags: (q.tags || []).join(', '),
      });
    } else {
      setEditQId(null);
      setQForm({ questionText: '', type: 'MCQ', difficulty: 'EASY', subjectId: '', marks: '5', options: '', correctAnswer: '', explanation: '', tags: '' });
    }
    setShowQForm(true);
  };

  // ============== Exams ==============
  const fetchExams = async () => {
    setELoading(true);
    try {
      const sp = new URLSearchParams({
        search: eSearch, status: eStatusFilter,
        page: String(ePage), limit: String(ePageSize), sortBy: 'createdAt', sortOrder: 'desc',
      });
      const json = await fetchApi(`/exams/teacher/exams?${sp}`);
      if (json.success) { setExams(json.data); setETotal(json.pagination?.total || json.data?.length || 0); }
    } catch { toast.error('Failed to load exams'); } finally { setELoading(false); }
  };

  const fetchAnalytics = async () => {
    try {
      const json = await fetchApi('/exams/teacher/analytics');
      if (json.success) setAnalytics(json.data);
    } catch { /* ignore */ }
  };

  const fetchReferenceData = async () => {
    try {
      const [sRes, bRes] = await Promise.all([
        fetch(`${API_BASE}/subjects?limit=200`, { credentials: 'include' }),
        fetch(`${API_BASE}/batches?limit=200`, { credentials: 'include' }),
      ]);
      const [sJson, bJson] = await Promise.all([sRes.json(), bRes.json()]);
      if (sJson.success) setSubjects(sJson.data);
      if (bJson.success) setBatches(bJson.data);
    } catch { /* ignore */ }
  };

  const handleSaveE = async () => {
    setESaving(true);
    try {
      const method = editEId ? 'PUT' : 'POST';
      const url = editEId ? `/exams/teacher/exams/${editEId}` : '/exams/teacher/exams';
      await fetchApi(url, { method, body: JSON.stringify({ ...eForm, durationMinutes: Number(eForm.durationMinutes), passPercentage: 40 }) });
      toast.success(editEId ? 'Exam updated' : 'Exam created');
      setShowEForm(false);
      window.location.reload();
    } catch (e: any) { toast.error(e.message || 'Save failed'); } finally { setESaving(false); }
  };

  const handleDeleteE = async (id: string) => {
    if (!confirm('Delete this exam?')) return;
    try {
      await fetchApi(`/exams/teacher/exams/${id}`, { method: 'DELETE' });
      toast.success('Exam deleted');
      window.location.reload();
    } catch { toast.error('Delete failed'); }
  };

  const handlePublishE = async (id: string) => {
    try {
      await fetchApi(`/exams/teacher/exams/${id}/publish`, { method: 'POST' });
      toast.success('Exam published');
      window.location.reload();
    } catch { toast.error('Publish failed'); }
  };

  const handlePublishResults = async (id: string) => {
    try {
      await fetchApi(`/exams/teacher/exams/${id}/publish-results`, { method: 'POST' });
      toast.success('Results published');
      window.location.reload();
    } catch { toast.error('Publish results failed'); }
  };

  const openEForm = (exam?: any) => {
    if (exam) {
      setEditEId(exam.id);
      setEForm({
        title: exam.title || '', subjectId: exam.subjectId || exam.subject?.id || '',
        batchId: exam.batchId || exam.batch?.id || '', durationMinutes: String(exam.durationMinutes || 60),
        startDate: exam.startDate ? exam.startDate.slice(0, 16) : '', endDate: exam.endDate ? exam.endDate.slice(0, 16) : '',
        description: exam.description || '', instructions: exam.instructions || '',
      });
    } else {
      setEditEId(null);
      setEForm({ title: '', subjectId: '', batchId: '', durationMinutes: '60', startDate: '', endDate: '', description: '', instructions: '' });
    }
    setShowEForm(true);
  };

  // ============== Manage Questions ==============
  const openManageQ = async (exam: any) => {
    setManageExamId(exam.id);
    setShowManageQ(true);
    fetchBankQuestions(exam.subjectId || exam.subject?.id || '');
    fetchExamQuestions(exam.id);
  };

  const handleToggleQ = (qId: string) => {
    setSelectedQIds((prev) => {
      const next = new Set(prev);
      if (next.has(qId)) next.delete(qId); else next.add(qId);
      return next;
    });
  };

  const handleSaveManageQ = async () => {
    if (!manageExamId) return;
    setManageQSaving(true);
    try {
      const existingIds = new Set(examQuestions.map((q: any) => q.id || q.questionId));
      const toAdd: string[] = [];
      const toRemove: string[] = [];
      selectedQIds.forEach((id) => { if (!existingIds.has(id)) toAdd.push(id); });
      existingIds.forEach((id) => { if (!selectedQIds.has(id)) toRemove.push(id); });
      for (const qId of toAdd) {
        await fetchApi(`/exams/teacher/exams/${manageExamId}/questions/${qId}`, { method: 'POST' });
      }
      for (const qId of toRemove) {
        await fetchApi(`/exams/teacher/exams/${manageExamId}/questions/${qId}`, { method: 'DELETE' });
      }
      toast.success('Questions updated');
      setShowManageQ(false);
      fetchExams();
    } catch { toast.error('Failed to update questions'); } finally { setManageQSaving(false); }
  };

  // ============== Attempts ==============
  const handleViewAttempts = async (examId: string) => {
    setShowAttempts(true);
    setAttemptsLoading(true);
    try {
      const json = await fetchApi(`/exams/teacher/exams/${examId}/attempts`);
      if (json.success) setAttempts(json.data);
    } catch { toast.error('Failed to load attempts'); } finally { setAttemptsLoading(false); }
  };

  // ============== Grading ==============
  const openGrading = async (attempt: any) => {
    setGradingLoading(true);
    setShowGrading(true);
    try {
      const json = await fetchApi(`/exams/student/attempts/${attempt.id}`);
      if (json.success) {
        setGradingAttempt(json.data);
        const inputs: Record<string, { marksObtained: number; feedback: string }> = {};
        (json.data?.answers || []).forEach((a: any) => {
          inputs[a.id] = { marksObtained: a.marksObtained || 0, feedback: a.feedback || '' };
        });
        setGradeInputs(inputs);
      }
    } catch { toast.error('Failed to load attempt details'); } finally { setGradingLoading(false); }
  };

  const handleGradeChange = (answerId: string, field: string, value: any) => {
    setGradeInputs(prev => ({
      ...prev,
      [answerId]: { ...prev[answerId], [field]: field === 'marksObtained' ? Number(value) : value },
    }));
  };

  const saveGrade = async (answerId: string) => {
    try {
      const input = gradeInputs[answerId];
      await fetchApi(`/exams/teacher/attempts/${gradingAttempt.id}/answers/${answerId}/grade`, {
        method: 'PUT',
        body: JSON.stringify({ marksObtained: input.marksObtained, feedback: input.feedback }),
      });
      toast.success('Grade saved');
      openGrading(gradingAttempt);
    } catch { toast.error('Failed to save grade'); }
  };

  const evaluateAll = async () => {
    if (!gradingAttempt) return;
    try {
      await fetchApi(`/exams/teacher/attempts/${gradingAttempt.id}/evaluate`, { method: 'POST' });
      toast.success('Auto-evaluation complete');
      openGrading(gradingAttempt);
    } catch { toast.error('Evaluation failed'); }
  };

  // Effects
  useEffect(() => { fetchAnalytics(); fetchReferenceData(); }, []);
  useEffect(() => { fetchQuestions(); }, [qSearch, qTypeFilter, qDiffFilter, qPage, qPageSize]);
  useEffect(() => { fetchExams(); }, [eSearch, eStatusFilter, ePage, ePageSize]);

  // ============== Render ==============
  const tabClass = (tab: string) =>
    `inline-flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-4 py-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.1em] transition-colors ${
      activeTab === tab
        ? 'border-brass text-foreground'
        : 'border-transparent text-muted-foreground hover:border-foreground/20 hover:text-foreground'
    }`;

  return (
    <div className="space-y-6">
      <DashboardHero
        eyebrow="Examination board"
        title="Examinations"
        description="Curate the question bank, compose timed assessments, and evaluate student attempts."
      />

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto border-b border-border">
        <button type="button" className={tabClass('questions')} onClick={() => setActiveTab('questions')}>
          <FileText className="h-3.5 w-3.5" />
          Question Bank
        </button>
        <button type="button" className={tabClass('exams')} onClick={() => setActiveTab('exams')}>
          <ListTodo className="h-3.5 w-3.5" />
          My Exams
        </button>
      </div>

      {activeTab === 'questions' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="editorial-kicker text-brass">Item archive</p>
              <h2 className="font-display text-[22px] font-medium text-foreground">Question Bank</h2>
            </div>
            <Button size="sm" onClick={() => openQForm()}>
              <Plus className="h-4 w-4" />
              Create Question
            </Button>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
            <Input
              placeholder="Search by text or tags..."
              value={qSearch}
              onChange={(e) => { setQSearch(e.target.value); setQPage(1); }}
              className="w-full sm:max-w-xs"
            />
            <div className="w-full sm:w-40">
              <Select value={qTypeFilter} onValueChange={(v) => { setQTypeFilter(v); setQPage(1); }}>
                <SelectTrigger><SelectValue placeholder="Type" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">ALL</SelectItem>
                  <SelectItem value="MCQ">MCQ</SelectItem>
                  <SelectItem value="TRUE_FALSE">True/False</SelectItem>
                  <SelectItem value="SHORT_ANSWER">Short Answer</SelectItem>
                  <SelectItem value="LONG_ANSWER">Long Answer</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="w-full sm:w-40">
              <Select value={qDiffFilter} onValueChange={(v) => { setQDiffFilter(v); setQPage(1); }}>
                <SelectTrigger><SelectValue placeholder="Difficulty" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">ALL</SelectItem>
                  <SelectItem value="EASY">Easy</SelectItem>
                  <SelectItem value="MEDIUM">Medium</SelectItem>
                  <SelectItem value="HARD">Hard</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Question</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Difficulty</TableHead>
                    <TableHead>Marks</TableHead>
                    <TableHead>Tags</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {qLoading ? (
                    <TableRow><TableCell colSpan={7} className="py-10 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin text-muted-foreground" /></TableCell></TableRow>
                  ) : questions.length === 0 ? (
                    <TableRow><TableCell colSpan={7} className="py-10 text-center font-mono text-xs text-muted-foreground">No questions found</TableCell></TableRow>
                  ) : questions.map((q: any) => (
                    <TableRow key={q.id}>
                      <TableCell className="max-w-[260px] truncate font-medium text-foreground">{q.questionText}</TableCell>
                      <TableCell><Badge variant={typeVariants[q.type] || 'secondary'}>{q.type}</Badge></TableCell>
                      <TableCell><Badge variant={difficultyVariants[q.difficulty] || 'secondary'}>{q.difficulty}</Badge></TableCell>
                      <TableCell className="font-mono tabular-nums">{q.marks}</TableCell>
                      <TableCell className="max-w-[160px]">
                        <div className="flex flex-wrap gap-1">
                          {(q.tags || []).map((t: string, i: number) => (
                            <Badge key={i} variant="secondary">{t}</Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-[12px] text-muted-foreground tabular-nums">{q.createdAt ? new Date(q.createdAt).toLocaleDateString() : '-'}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="sm" aria-label="View question" title="View" onClick={() => { setViewQ(q); setShowViewQ(true); }}><Eye className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="sm" aria-label="Edit question" title="Edit" onClick={() => openQForm(q)}><Pencil className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="sm" aria-label="Delete question" title="Delete" onClick={() => handleDeleteQ(q.id)}><Trash2 className="h-4 w-4 text-oxblood-600 dark:text-oxblood-300" /></Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Question Pagination */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-muted-foreground">Rows per page:</span>
              <select
                className="rounded-sm border border-input bg-card px-2 py-1 font-mono text-[12px] text-foreground tabular-nums"
                value={qPageSize}
                onChange={(e) => { setQPageSize(Number(e.target.value)); setQPage(1); }}
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11.5px] text-muted-foreground tabular-nums">
                Page {qPage} of {Math.max(1, Math.ceil(qTotal / qPageSize))}
              </span>
              <Button variant="outline" size="sm" disabled={qPage <= 1} onClick={() => setQPage((p) => Math.max(1, p - 1))}>Prev</Button>
              <Button variant="outline" size="sm" disabled={qPage >= Math.ceil(qTotal / qPageSize)} onClick={() => setQPage((p) => p + 1)}>Next</Button>
            </div>
          </div>

          {/* View Question Dialog */}
          <Dialog open={showViewQ} onOpenChange={setShowViewQ}>
            <DialogContent className="max-h-[80vh] max-w-lg overflow-y-auto">
              <DialogHeader><DialogTitle>Question Details</DialogTitle></DialogHeader>
              {viewQ && (
                <div className="grid gap-4 text-[13.5px]">
                  <div><Label>Question Text</Label><p className="mt-1 whitespace-pre-wrap leading-relaxed text-foreground">{viewQ.questionText}</p></div>
                  <div className="grid grid-cols-1 gap-3 border-y border-border py-3 sm:grid-cols-3 sm:gap-4">
                    <div><Label>Type</Label><div className="mt-1.5"><Badge variant={typeVariants[viewQ.type] || 'secondary'}>{viewQ.type}</Badge></div></div>
                    <div><Label>Difficulty</Label><div className="mt-1.5"><Badge variant={difficultyVariants[viewQ.difficulty] || 'secondary'}>{viewQ.difficulty}</Badge></div></div>
                    <div><Label>Marks</Label><p className="mt-1.5 font-mono font-medium tabular-nums">{viewQ.marks}</p></div>
                  </div>
                  {viewQ.type === 'MCQ' && viewQ.options && (
                    <div><Label>Options</Label><pre className="mt-1 whitespace-pre-wrap rounded-sm border border-border bg-secondary/60 p-3 font-mono text-[11.5px] text-foreground">{JSON.stringify(viewQ.options, null, 2)}</pre></div>
                  )}
                  <div><Label>Correct Answer</Label><p className="mt-1 font-medium text-foreground">{viewQ.correctAnswer || '-'}</p></div>
                  {viewQ.explanation && <div><Label>Explanation</Label><p className="mt-1 whitespace-pre-wrap leading-relaxed text-muted-foreground">{viewQ.explanation}</p></div>}
                  <div><Label>Tags</Label><div className="mt-1.5 flex flex-wrap gap-1.5">{(viewQ.tags || []).map((t: string, i: number) => <Badge key={i} variant="secondary">{t}</Badge>)}</div></div>
                </div>
              )}
            </DialogContent>
          </Dialog>

          {/* Create/Edit Question Dialog */}
          <Dialog open={showQForm} onOpenChange={setShowQForm}>
            <DialogContent className="max-h-[80vh] max-w-lg overflow-y-auto">
              <DialogHeader><DialogTitle>{editQId ? 'Edit Question' : 'Create Question'}</DialogTitle></DialogHeader>
              <div className="grid gap-4">
                <div className="space-y-1.5"><Label>Question Text *</Label><Textarea value={qForm.questionText || ''} onChange={(e) => setQForm({ ...qForm, questionText: e.target.value })} rows={3} /></div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="space-y-1.5"><Label>Type *</Label>
                    <Select value={qForm.type || 'MCQ'} onValueChange={(v) => setQForm({ ...qForm, type: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="MCQ">MCQ</SelectItem>
                        <SelectItem value="TRUE_FALSE">True/False</SelectItem>
                        <SelectItem value="SHORT_ANSWER">Short Answer</SelectItem>
                        <SelectItem value="LONG_ANSWER">Long Answer</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5"><Label>Difficulty *</Label>
                    <Select value={qForm.difficulty || 'EASY'} onValueChange={(v) => setQForm({ ...qForm, difficulty: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="EASY">Easy</SelectItem>
                        <SelectItem value="MEDIUM">Medium</SelectItem>
                        <SelectItem value="HARD">Hard</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5"><Label>Marks *</Label><Input type="number" value={qForm.marks || ''} onChange={(e) => setQForm({ ...qForm, marks: e.target.value })} /></div>
                </div>
                {qForm.type === 'MCQ' && (
                  <div className="space-y-1.5"><Label>Options (JSON array)</Label><Textarea value={qForm.options || ''} onChange={(e) => setQForm({ ...qForm, options: e.target.value })} rows={3} className="font-mono text-[12px]" placeholder='["Option A","Option B","Option C","Option D"]' /></div>
                )}
                <div className="space-y-1.5"><Label>Correct Answer *</Label><Input value={qForm.correctAnswer || ''} onChange={(e) => setQForm({ ...qForm, correctAnswer: e.target.value })} /></div>
                <div className="space-y-1.5"><Label>Subject *</Label>
                  <Select value={qForm.subjectId || ''} onValueChange={(v) => setQForm({ ...qForm, subjectId: v })}>
                    <SelectTrigger><SelectValue placeholder="Select subject" /></SelectTrigger>
                    <SelectContent>
                      {subjects.map((s: any) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5"><Label>Explanation</Label><Textarea value={qForm.explanation || ''} onChange={(e) => setQForm({ ...qForm, explanation: e.target.value })} rows={2} /></div>
                <div className="space-y-1.5"><Label>Tags (comma separated)</Label><Input value={qForm.tags || ''} onChange={(e) => setQForm({ ...qForm, tags: e.target.value })} placeholder="math, algebra, beginner" /></div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setShowQForm(false)}>Cancel</Button>
                <Button onClick={handleSaveQ} disabled={qSaving}>{qSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}Save</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      )}

      {activeTab === 'exams' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="editorial-kicker text-brass">Assessment ledger</p>
              <h2 className="font-display text-[22px] font-medium text-foreground">My Exams</h2>
            </div>
            <Button size="sm" onClick={() => openEForm()}>
              <Plus className="h-4 w-4" />
              Create Exam
            </Button>
          </div>

          {/* Analytics Ledger Strip */}
          {analytics && (
            <div className="grid divide-y divide-border border-b border-foreground/15 min-[360px]:grid-cols-2 min-[360px]:divide-y-0 lg:grid-cols-4 lg:divide-x">
              <div className="px-5 py-4">
                <p className="editorial-kicker text-muted-foreground">Total Exams</p>
                <p className="mt-2 font-display text-3xl font-medium leading-none text-foreground tabular-nums">{analytics.totalExams || 0}</p>
              </div>
              <div className="px-5 py-4 min-[360px]:border-l min-[360px]:border-border lg:border-l-0">
                <p className="editorial-kicker text-muted-foreground">Draft</p>
                <p className="mt-2 font-display text-3xl font-medium leading-none text-brass-600 dark:text-brass-300 tabular-nums">{analytics.draftExams || 0}</p>
              </div>
              <div className="px-5 py-4 min-[360px]:border-t min-[360px]:border-border lg:border-t-0">
                <p className="editorial-kicker text-muted-foreground">Published</p>
                <p className="mt-2 font-display text-3xl font-medium leading-none text-pine-600 dark:text-pine-300 tabular-nums">{analytics.publishedExams || 0}</p>
              </div>
              <div className="px-5 py-4 min-[360px]:border-l min-[360px]:border-t min-[360px]:border-border lg:border-l-0 lg:border-t-0">
                <p className="editorial-kicker text-muted-foreground">Live</p>
                <p className="mt-2 font-display text-3xl font-medium leading-none text-primary tabular-nums">{analytics.liveExams || 0}</p>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
            <Input
              placeholder="Search by title..."
              value={eSearch}
              onChange={(e) => { setESearch(e.target.value); setEPage(1); }}
              className="w-full sm:max-w-xs"
            />
            <div className="w-full sm:w-40">
              <Select value={eStatusFilter} onValueChange={(v) => { setEStatusFilter(v); setEPage(1); }}>
                <SelectTrigger><SelectValue placeholder="Status" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">ALL</SelectItem>
                  <SelectItem value="DRAFT">Draft</SelectItem>
                  <SelectItem value="PUBLISHED">Published</SelectItem>
                  <SelectItem value="LIVE">Live</SelectItem>
                  <SelectItem value="COMPLETED">Completed</SelectItem>
                  <SelectItem value="ARCHIVED">Archived</SelectItem>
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
                    <TableHead>Batch</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Total Marks</TableHead>
                    <TableHead>Start Date</TableHead>
                    <TableHead>End Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Questions</TableHead>
                    <TableHead>Attempts</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {eLoading ? (
                    <TableRow><TableCell colSpan={11} className="py-10 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin text-muted-foreground" /></TableCell></TableRow>
                  ) : exams.length === 0 ? (
                    <TableRow><TableCell colSpan={11} className="py-10 text-center font-mono text-xs text-muted-foreground">No exams found</TableCell></TableRow>
                  ) : exams.map((exam: any) => (
                    <TableRow key={exam.id}>
                      <TableCell className="max-w-[160px] truncate font-medium text-foreground">{exam.title}</TableCell>
                      <TableCell className="text-[12.5px]">{exam.subject?.name || '-'}</TableCell>
                      <TableCell className="text-[12.5px] text-muted-foreground">{exam.batch?.name || '-'}</TableCell>
                      <TableCell className="font-mono text-[12px] tabular-nums">{exam.durationMinutes}m</TableCell>
                      <TableCell className="font-mono tabular-nums">{exam.totalMarks || '-'}</TableCell>
                      <TableCell className="font-mono text-[12px] text-muted-foreground tabular-nums">{exam.startDate ? new Date(exam.startDate).toLocaleDateString() : '-'}</TableCell>
                      <TableCell className="font-mono text-[12px] text-muted-foreground tabular-nums">{exam.endDate ? new Date(exam.endDate).toLocaleDateString() : '-'}</TableCell>
                      <TableCell><Badge variant={examStatusVariants[exam.status] || 'secondary'}>{exam.status}</Badge></TableCell>
                      <TableCell className="font-mono tabular-nums">{exam._count?.questions ?? exam.questions?.length ?? '-'}</TableCell>
                      <TableCell className="font-mono tabular-nums">{exam._count?.attempts ?? '-'}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="sm" aria-label="View exam" title="View" onClick={() => { setViewExam(exam); setShowViewExam(true); }}><Eye className="h-4 w-4" /></Button>
                          {exam.status === 'DRAFT' && <Button variant="ghost" size="sm" aria-label="Edit exam" title="Edit" onClick={() => openEForm(exam)}><Pencil className="h-4 w-4" /></Button>}
                          {exam.status === 'DRAFT' && <Button variant="ghost" size="sm" aria-label="Manage questions" title="Manage questions" onClick={() => openManageQ(exam)}><ListTodo className="h-4 w-4" /></Button>}
                          {exam.status === 'DRAFT' && <Button variant="ghost" size="sm" aria-label="Publish exam" title="Publish" onClick={() => handlePublishE(exam.id)}><CheckCircle className="h-4 w-4 text-pine-600 dark:text-pine-300" /></Button>}
                          {(exam.status === 'LIVE' || exam.status === 'COMPLETED') && <Button variant="ghost" size="sm" aria-label="Publish results" title="Publish results" onClick={() => handlePublishResults(exam.id)}><CheckCircle className="h-4 w-4 text-pine-600 dark:text-pine-300" /></Button>}
                          <Button variant="ghost" size="sm" aria-label="View attempts" title="Attempts" onClick={() => handleViewAttempts(exam.id)}><Users className="h-4 w-4" /></Button>
                          {exam.status === 'DRAFT' && <Button variant="ghost" size="sm" aria-label="Delete exam" title="Delete" onClick={() => handleDeleteE(exam.id)}><Trash2 className="h-4 w-4 text-oxblood-600 dark:text-oxblood-300" /></Button>}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Exam Pagination */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-muted-foreground">Rows per page:</span>
              <select
                className="rounded-sm border border-input bg-card px-2 py-1 font-mono text-[12px] text-foreground tabular-nums"
                value={ePageSize}
                onChange={(e) => { setEPageSize(Number(e.target.value)); setEPage(1); }}
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11.5px] text-muted-foreground tabular-nums">
                Page {ePage} of {Math.max(1, Math.ceil(eTotal / ePageSize))}
              </span>
              <Button variant="outline" size="sm" disabled={ePage <= 1} onClick={() => setEPage((p) => Math.max(1, p - 1))}>Prev</Button>
              <Button variant="outline" size="sm" disabled={ePage >= Math.ceil(eTotal / ePageSize)} onClick={() => setEPage((p) => p + 1)}>Next</Button>
            </div>
          </div>

          {/* Create/Edit Exam Dialog */}
          <Dialog open={showEForm} onOpenChange={setShowEForm}>
            <DialogContent className="max-h-[80vh] max-w-lg overflow-y-auto">
              <DialogHeader><DialogTitle>{editEId ? 'Edit Exam' : 'Create Exam'}</DialogTitle></DialogHeader>
              <div className="grid gap-4">
                <div className="space-y-1.5"><Label>Title *</Label><Input value={eForm.title || ''} onChange={(e) => setEForm({ ...eForm, title: e.target.value })} /></div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5"><Label>Subject *</Label>
                    <Select value={eForm.subjectId || ''} onValueChange={(v) => setEForm({ ...eForm, subjectId: v })}>
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>{subjects.map((s: any) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5"><Label>Batch *</Label>
                    <Select value={eForm.batchId || ''} onValueChange={(v) => setEForm({ ...eForm, batchId: v })}>
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>{batches.map((b: any) => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5"><Label>Duration (minutes) *</Label><Input type="number" value={eForm.durationMinutes || ''} onChange={(e) => setEForm({ ...eForm, durationMinutes: e.target.value })} /></div>
                  <div className="space-y-1.5"><Label>Pass Percentage</Label><Input type="number" value="40" disabled className="opacity-60" /></div>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5"><Label>Start Date *</Label><Input type="datetime-local" value={eForm.startDate || ''} onChange={(e) => setEForm({ ...eForm, startDate: e.target.value })} /></div>
                  <div className="space-y-1.5"><Label>End Date *</Label><Input type="datetime-local" value={eForm.endDate || ''} onChange={(e) => setEForm({ ...eForm, endDate: e.target.value })} /></div>
                </div>
                <div className="space-y-1.5"><Label>Description</Label><Textarea value={eForm.description || ''} onChange={(e) => setEForm({ ...eForm, description: e.target.value })} rows={2} /></div>
                <div className="space-y-1.5"><Label>Instructions</Label><Textarea value={eForm.instructions || ''} onChange={(e) => setEForm({ ...eForm, instructions: e.target.value })} rows={2} /></div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setShowEForm(false)}>Cancel</Button>
                <Button onClick={handleSaveE} disabled={eSaving}>{eSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}Save</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* View Exam Dialog */}
          <Dialog open={showViewExam} onOpenChange={setShowViewExam}>
            <DialogContent className="max-h-[80vh] max-w-2xl overflow-y-auto">
              <DialogHeader><DialogTitle>{viewExam?.title}</DialogTitle></DialogHeader>
              {viewExam && (
                <div className="grid gap-4 text-[13.5px]">
                  <div className="grid grid-cols-1 gap-3 border-y border-border py-3 sm:grid-cols-2 sm:gap-4">
                    <div><Label>Subject</Label><p className="mt-1 font-medium">{viewExam.subject?.name || '-'}</p></div>
                    <div><Label>Batch</Label><p className="mt-1 font-medium">{viewExam.batch?.name || '-'}</p></div>
                    <div><Label>Duration</Label><p className="mt-1 font-mono tabular-nums">{viewExam.durationMinutes} minutes</p></div>
                    <div><Label>Total Marks</Label><p className="mt-1 font-mono font-medium tabular-nums">{viewExam.totalMarks || '-'}</p></div>
                    <div><Label>Start Date</Label><p className="mt-1 font-mono text-[12px] text-muted-foreground tabular-nums">{viewExam.startDate ? new Date(viewExam.startDate).toLocaleString() : '-'}</p></div>
                    <div><Label>End Date</Label><p className="mt-1 font-mono text-[12px] text-muted-foreground tabular-nums">{viewExam.endDate ? new Date(viewExam.endDate).toLocaleString() : '-'}</p></div>
                    <div><Label>Status</Label><div className="mt-1.5"><Badge variant={examStatusVariants[viewExam.status] || 'secondary'}>{viewExam.status}</Badge></div></div>
                    <div><Label>Pass Percentage</Label><p className="mt-1 font-mono tabular-nums">{viewExam.passPercentage ?? 40}%</p></div>
                  </div>
                  {viewExam.description && <div><Label>Description</Label><p className="mt-1 whitespace-pre-wrap leading-relaxed text-muted-foreground">{viewExam.description}</p></div>}
                  {viewExam.instructions && <div><Label>Instructions</Label><p className="mt-1 whitespace-pre-wrap leading-relaxed text-muted-foreground">{viewExam.instructions}</p></div>}
                  <div>
                    <Label>Questions ({viewExam.questions?.length || 0})</Label>
                    {viewExam.questions && viewExam.questions.length > 0 ? (
                      <div className="mt-1.5 divide-y divide-border rounded-sm border border-border">
                        {(viewExam.questions || []).map((q: any, i: number) => (
                          <div key={q.id || i} className="flex flex-wrap items-center gap-2 p-2.5 text-[12.5px] sm:gap-3">
                            <span className="w-6 shrink-0 font-mono text-[11px] text-brass tabular-nums">{String(i + 1).padStart(2, '0')}.</span>
                            <span className="min-w-0 flex-1 truncate text-foreground">{q.questionText || q.question?.questionText}</span>
                            <Badge variant={typeVariants[q.type || q.question?.type] || 'secondary'} className="shrink-0">{q.type || q.question?.type}</Badge>
                            <span className="shrink-0 text-right font-mono text-[11.5px] font-medium text-muted-foreground tabular-nums">{q.marks || q.question?.marks} marks</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-1 font-mono text-xs text-muted-foreground">No questions added yet</p>
                    )}
                  </div>
                </div>
              )}
            </DialogContent>
          </Dialog>

          {/* Manage Questions Dialog */}
          <Dialog open={showManageQ} onOpenChange={setShowManageQ}>
            <DialogContent className="max-h-[80vh] max-w-2xl overflow-y-auto">
              <DialogHeader><DialogTitle>Manage Questions</DialogTitle></DialogHeader>
              {bankQLoading ? (
                <div className="py-8"><Loader2 className="mx-auto h-5 w-5 animate-spin text-muted-foreground" /></div>
              ) : (
                <div className="grid gap-3">
                  <p className="text-[13px] text-muted-foreground">Select questions from the bank to add to this exam.</p>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-10"></TableHead>
                        <TableHead>Question</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Difficulty</TableHead>
                        <TableHead>Marks</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {bankQuestions.length === 0 ? (
                        <TableRow><TableCell colSpan={5} className="py-6 text-center font-mono text-xs text-muted-foreground">No questions in bank</TableCell></TableRow>
                      ) : bankQuestions.map((q: any) => (
                        <TableRow key={q.id}>
                          <TableCell>
                            <input
                              type="checkbox"
                              className="h-4 w-4 rounded-sm border-input accent-primary"
                              checked={selectedQIds.has(q.id)}
                              onChange={() => handleToggleQ(q.id)}
                            />
                          </TableCell>
                          <TableCell className="max-w-[300px] truncate text-foreground">{q.questionText}</TableCell>
                          <TableCell><Badge variant={typeVariants[q.type] || 'secondary'}>{q.type}</Badge></TableCell>
                          <TableCell><Badge variant={difficultyVariants[q.difficulty] || 'secondary'}>{q.difficulty}</Badge></TableCell>
                          <TableCell className="font-mono tabular-nums">{q.marks}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  <p className="font-mono text-[11.5px] text-muted-foreground tabular-nums">Selected: {selectedQIds.size} questions</p>
                </div>
              )}
              <DialogFooter>
                <Button variant="outline" onClick={() => setShowManageQ(false)}>Cancel</Button>
                <Button onClick={handleSaveManageQ} disabled={manageQSaving}>{manageQSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}Save Changes</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Attempts Dialog */}
          <Dialog open={showAttempts} onOpenChange={setShowAttempts}>
            <DialogContent className="max-h-[80vh] max-w-4xl overflow-y-auto">
              <DialogHeader><DialogTitle>Student Attempts</DialogTitle></DialogHeader>
              {attemptsLoading ? (
                <div className="py-8"><Loader2 className="mx-auto h-5 w-5 animate-spin text-muted-foreground" /></div>
              ) : attempts.length === 0 ? (
                <p className="py-8 text-center font-mono text-xs text-muted-foreground">No attempts yet</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Score</TableHead>
                      <TableHead>Percentage</TableHead>
                      <TableHead>Result</TableHead>
                      <TableHead>Submitted At</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {attempts.map((a: any) => (
                      <TableRow key={a.id}>
                        <TableCell className="font-medium text-foreground">{a.student?.firstName} {a.student?.lastName}</TableCell>
                        <TableCell><Badge variant={attemptStatusVariants[a.status] || 'secondary'}>{a.status}</Badge></TableCell>
                        <TableCell className="font-mono tabular-nums">{a.score !== null && a.score !== undefined ? a.score : '-'}</TableCell>
                        <TableCell className="font-mono tabular-nums">{a.percentage !== null && a.percentage !== undefined ? `${a.percentage}%` : '-'}</TableCell>
                        <TableCell>
                          {a.percentage !== null && a.percentage !== undefined ? (
                            <Badge variant={a.percentage >= 40 ? 'success' : 'destructive'}>
                              {a.percentage >= 40 ? 'Pass' : 'Fail'}
                            </Badge>
                          ) : '-'}
                        </TableCell>
                        <TableCell className="font-mono text-[11.5px] text-muted-foreground tabular-nums">{a.submittedAt ? new Date(a.submittedAt).toLocaleString() : '-'}</TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="sm" onClick={() => openGrading(a)}>
                            <Eye className="h-4 w-4" /> Grade
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </DialogContent>
          </Dialog>

          {/* Grading Dialog */}
          <Dialog open={showGrading} onOpenChange={setShowGrading}>
            <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Grade Attempt</DialogTitle>
                <DialogDescription>
                  {gradingAttempt?.student?.firstName} {gradingAttempt?.student?.lastName} — {gradingAttempt?.exam?.title}
                </DialogDescription>
              </DialogHeader>
              {gradingLoading ? (
                <div className="py-8"><Loader2 className="mx-auto h-5 w-5 animate-spin text-muted-foreground" /></div>
              ) : gradingAttempt ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-y border-border py-3 text-[13px]">
                    <span className="flex items-center gap-2">Status: <Badge variant={attemptStatusVariants[gradingAttempt.status] || 'secondary'}>{gradingAttempt.status}</Badge></span>
                    <span>Score: <strong className="font-mono tabular-nums">{gradingAttempt.score ?? '-'}</strong> <span className="text-muted-foreground">/ {gradingAttempt.totalMarks || gradingAttempt.exam?.totalMarks || '-'}</span></span>
                    <span>Percentage: <strong className="font-mono tabular-nums">{gradingAttempt.percentage ?? '-'}%</strong></span>
                    <Button variant="outline" size="sm" onClick={evaluateAll}>
                      <CheckCircle className="h-3.5 w-3.5 text-brass" />
                      Auto-grade MCQ/TF
                    </Button>
                  </div>
                  {gradingAttempt.answers?.length === 0 ? (
                    <p className="py-4 text-center font-mono text-xs text-muted-foreground">No answers submitted</p>
                  ) : (
                    <div className="space-y-4">
                      {gradingAttempt.answers?.map((answer: any) => {
                        const question = answer.question?.question || answer.question;
                        const isAutogradable = question?.questionType === 'MCQ' || question?.questionType === 'TRUE_FALSE';
                        return (
                          <div key={answer.id} className="space-y-3 rounded-sm border border-border bg-card p-4">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <span className="min-w-0 flex-1 font-display text-[15.5px] font-medium leading-snug text-foreground">{question?.questionText || 'Unknown question'}</span>
                              <Badge variant={typeVariants[question?.questionType] || 'secondary'} className="shrink-0">{question?.questionType}</Badge>
                            </div>
                            <div className="grid grid-cols-1 gap-4 text-[13px] sm:grid-cols-2">
                              <div>
                                <Label>Student's Answer</Label>
                                <p className="mt-1 rounded-sm border border-border/70 bg-secondary/55 p-2.5 text-[13px] text-foreground">
                                  {answer.selectedOption || answer.answerText || <span className="italic text-muted-foreground">Not answered</span>}
                                </p>
                                {isAutogradable && question?.correctAnswer && (
                                  <p className="mt-1.5 font-mono text-[11px] text-muted-foreground">
                                    Correct answer: <span className="font-medium text-pine-700 dark:text-pine-300">{question.correctAnswer}</span>
                                  </p>
                                )}
                              </div>
                              <div>
                                <Label>Marks (max: {answer.question?.marks || question?.marks || '-'})</Label>
                                <Input
                                  type="number"
                                  value={gradeInputs[answer.id]?.marksObtained ?? 0}
                                  onChange={(e) => handleGradeChange(answer.id, 'marksObtained', Number(e.target.value))}
                                  className="mt-1 font-mono tabular-nums"
                                  disabled={isAutogradable}
                                />
                                <Label className="mt-2.5 block">Feedback</Label>
                                <Input
                                  value={gradeInputs[answer.id]?.feedback || ''}
                                  onChange={(e) => handleGradeChange(answer.id, 'feedback', e.target.value)}
                                  className="mt-1"
                                  placeholder={isAutogradable ? 'Auto-graded' : 'Add feedback...'}
                                />
                              </div>
                            </div>
                            {!isAutogradable && (
                              <div className="flex justify-end">
                                <Button size="sm" variant="outline" onClick={() => saveGrade(answer.id)}>Save Grade</Button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : null}
            </DialogContent>
          </Dialog>
        </div>
      )}
    </div>
  );
}
