import { useState, useEffect } from 'react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Textarea } from '../../components/ui/textarea';
import { Label } from '../../components/ui/label';
import { Badge } from '../../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '../../components/ui/table';
import { Plus, Eye, Pencil, Trash2, Search, Loader2, List, BookOpen, FileQuestion, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { formatDate } from '../../lib/utils';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

async function fetchApi(path: string, options?: RequestInit) {
  const res = await fetch(`${API_BASE}${path}`, { credentials: 'include', headers: { 'Content-Type': 'application/json', ...options?.headers }, ...options });
  const json = await res.json();
  if (!json.success && !res.ok) throw new Error(json.error || 'Request failed');
  return json;
}

interface Subject { id: string; name: string; code?: string; }
interface Teacher { id: string; firstName: string; lastName: string; teacherId?: string; }
interface Batch { id: string; name: string; }
interface Meta { page: number; limit: number; total: number; totalPages: number; }

interface Question {
  id: string; questionText: string; questionType?: string; type: string; difficulty: string;
  subject: Subject; subjectId?: string; marks: number;
  tags?: string | string[]; options?: any; correctAnswer?: string;
  explanation?: string; status?: string; createdAt: string;
  teacherId?: string; teacher?: { id: string; firstName: string; lastName: string };
}

interface Exam {
  id: string; title: string; durationMinutes: number; totalMarks: number;
  startDate?: string; endDate?: string; status: string;
  description?: string; instructions?: string;
  subject: Subject; teacher: Teacher; batch: Batch;
  questions?: Question[]; createdAt: string;
  _count?: { attempts: number; questions: number };
}

const questionTypeColors: Record<string, string> = {
  MCQ: 'bg-primary-soft text-primary-soft-foreground border border-primary/25',
  TRUE_FALSE: 'bg-pine-600/10 text-pine-700 dark:bg-pine-400/15 dark:text-pine-300 border border-pine-600/25 dark:border-pine-400/30',
  SHORT_ANSWER: 'bg-pine-600/10 text-pine-700 dark:bg-pine-400/15 dark:text-pine-300 border border-pine-600/25 dark:border-pine-400/30',
  LONG_ANSWER: 'bg-brass-500/15 text-brass-700 dark:bg-brass-400/15 dark:text-brass-300 border border-brass-500/30 dark:border-brass-400/30',
};

const difficultyColors: Record<string, string> = {
  EASY: 'bg-pine-600/10 text-pine-700 dark:bg-pine-400/15 dark:text-pine-300 border border-pine-600/25 dark:border-pine-400/30',
  MEDIUM: 'bg-brass-500/15 text-brass-700 dark:bg-brass-400/15 dark:text-brass-300 border border-brass-500/30 dark:border-brass-400/30',
  HARD: 'bg-oxblood-500/10 text-oxblood-600 dark:bg-oxblood-400/15 dark:text-oxblood-300 border border-oxblood-500/25 dark:border-oxblood-400/30',
};

const examStatusColors: Record<string, string> = {
  DRAFT: 'bg-brass-500/15 text-brass-700 dark:bg-brass-400/15 dark:text-brass-300 border border-brass-500/30 dark:border-brass-400/30',
  PUBLISHED: 'bg-pine-600/10 text-pine-700 dark:bg-pine-400/15 dark:text-pine-300 border border-pine-600/25 dark:border-pine-400/30',
  SCHEDULED: 'bg-primary-soft text-primary-soft-foreground border border-primary/25',
  LIVE: 'bg-pine-600/10 text-pine-700 dark:bg-pine-400/15 dark:text-pine-300 border border-pine-600/25 dark:border-pine-400/30',
  COMPLETED: 'bg-secondary text-muted-foreground border border-border',
  ARCHIVED: 'bg-oxblood-500/10 text-oxblood-600 dark:bg-oxblood-400/15 dark:text-oxblood-300 border border-oxblood-500/25 dark:border-oxblood-400/30',
};

const QUESTION_TYPES = ['MCQ', 'TRUE_FALSE', 'SHORT_ANSWER', 'LONG_ANSWER'] as const;
const DIFFICULTY_LEVELS = ['EASY', 'MEDIUM', 'HARD'] as const;
const EXAM_STATUSES = ['DRAFT', 'PUBLISHED', 'SCHEDULED', 'LIVE', 'COMPLETED', 'ARCHIVED'] as const;

function normalizeQuestions(arr: any[]) {
  return (arr || []).map((q: any) => ({ ...q, type: q.type || q.questionType }));
}

function buildQuery(params: Record<string, string | number | boolean | undefined>) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '' && v !== 'ALL') sp.set(k, String(v)); });
  return sp.toString();
}

function getTags(tags?: string | string[]): string {
  if (!tags) return '';
  if (Array.isArray(tags)) return tags.join(', ');
  return tags;
}

export default function ExamsPage() {
  const [activeTab, setActiveTab] = useState<'questions' | 'exams'>('questions');

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);

  // Questions state
  const [questions, setQuestions] = useState<Question[]>([]);
  const [qMeta, setQMeta] = useState<Meta>({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [qLoading, setQLoading] = useState(false);
  const [qSearch, setQSearch] = useState('');
  const [qSubjectFilter, setQSubjectFilter] = useState('');
  const [qTypeFilter, setQTypeFilter] = useState('ALL');
  const [qDifficultyFilter, setQDifficultyFilter] = useState('ALL');
  const [qPage, setQPage] = useState(1);
  const [qLimit, setQLimit] = useState(20);
  const [qAnalytics, setQAnalytics] = useState<any>(null);
  const [showQForm, setShowQForm] = useState(false);
  const [editQId, setEditQId] = useState<string | null>(null);
  const [qForm, setQForm] = useState<Record<string, string>>({});
  const [qSaving, setQSaving] = useState(false);
  const [viewQ, setViewQ] = useState<Question | null>(null);
  const [showViewQ, setShowViewQ] = useState(false);

  // Exams state
  const [exams, setExams] = useState<Exam[]>([]);
  const [eMeta, setEMeta] = useState<Meta>({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [eLoading, setELoading] = useState(false);
  const [eSearch, setESearch] = useState('');
  const [eStatusFilter, setEStatusFilter] = useState('ALL');
  const [eSubjectFilter, setESubjectFilter] = useState('');
  const [ePage, setEPage] = useState(1);
  const [eLimit, setELimit] = useState(20);
  const [eAnalytics, setEAnalytics] = useState<any>(null);
  const [showEForm, setShowEForm] = useState(false);
  const [editEId, setEditEId] = useState<string | null>(null);
  const [eForm, setEForm] = useState<Record<string, string>>({});
  const [eSaving, setESaving] = useState(false);
  const [viewExam, setViewExam] = useState<Exam | null>(null);
  const [showViewE, setShowViewE] = useState(false);

  // Add questions to exam state
  const [showAddQ, setShowAddQ] = useState(false);
  const [addQExamId, setAddQExamId] = useState<string | null>(null);
  const [addQExamTitle, setAddQExamTitle] = useState('');
  const [availableQs, setAvailableQs] = useState<Question[]>([]);
  const [aqLoading, setAqLoading] = useState(false);
  const [aqSubjectFilter, setAqSubjectFilter] = useState('');
  const [aqTypeFilter, setAqTypeFilter] = useState('ALL');
  const [selectedQIds, setSelectedQIds] = useState<string[]>([]);

  // Fetch reference data
  useEffect(() => {
    fetchApi('/subjects?limit=200').then((d: any) => setSubjects(d.data || d || [])).catch(() => {});
    fetchApi('/teachers?limit=200').then((d: any) => setTeachers(d.data || d || [])).catch(() => {});
    fetchApi('/batches?limit=200').then((d: any) => setBatches(d.data || d || [])).catch(() => {});
  }, []);

  // --- Question Bank ---
  const fetchQuestions = async () => {
    setQLoading(true);
    try {
      const q = buildQuery({ search: qSearch, subjectId: qSubjectFilter, questionType: qTypeFilter, difficulty: qDifficultyFilter, page: qPage, limit: qLimit, sortBy: 'createdAt', sortOrder: 'desc' });
      const res = await fetch(`${API_BASE}/exams/teacher/questions?${q}`, { credentials: 'include' });
      const json = await res.json();
      if (json.success) { setQuestions(normalizeQuestions(json.data)); if (json.meta) setQMeta(json.meta); }
    } catch { toast.error('Failed to load questions'); } finally { setQLoading(false); }
  };

  const fetchQAnalytics = async () => {
    try {
      const [mcq, tf, sa, la] = await Promise.all([
        fetch(`${API_BASE}/exams/teacher/questions?questionType=MCQ&limit=1`, { credentials: 'include' }).then(r => r.json()),
        fetch(`${API_BASE}/exams/teacher/questions?questionType=TRUE_FALSE&limit=1`, { credentials: 'include' }).then(r => r.json()),
        fetch(`${API_BASE}/exams/teacher/questions?questionType=SHORT_ANSWER&limit=1`, { credentials: 'include' }).then(r => r.json()),
        fetch(`${API_BASE}/exams/teacher/questions?questionType=LONG_ANSWER&limit=1`, { credentials: 'include' }).then(r => r.json()),
      ]);
      setQAnalytics({
        total: (mcq.meta?.total || 0) + (tf.meta?.total || 0) + (sa.meta?.total || 0) + (la.meta?.total || 0),
        mcq: mcq.meta?.total || 0,
        trueFalse: tf.meta?.total || 0,
        shortAnswer: sa.meta?.total || 0,
        longAnswer: la.meta?.total || 0,
      });
    } catch { /* ignore */ }
  };

  useEffect(() => { if (activeTab === 'questions') fetchQuestions(); }, [activeTab, qSearch, qSubjectFilter, qTypeFilter, qDifficultyFilter, qPage, qLimit]);
  useEffect(() => { if (activeTab === 'questions') fetchQAnalytics(); }, [activeTab]);

  const openCreateQ = () => {
    setEditQId(null);
    setQForm({ questionText: '', type: 'MCQ', difficulty: 'MEDIUM', subjectId: '', teacherId: '', marks: '1', options: '', correctAnswer: '', explanation: '', tags: '' });
    setShowQForm(true);
  };

  const openEditQ = (q: Question) => {
    setEditQId(q.id);
    setQForm({
      questionText: q.questionText,
      type: q.questionType || q.type || 'MCQ',
      difficulty: q.difficulty,
      subjectId: q.subject?.id || q.subjectId || '',
      teacherId: q.teacher?.id || q.teacherId || '',
      marks: String(q.marks),
      options: q.options && typeof q.options === 'object' ? JSON.stringify(q.options, null, 2) : (q.options || ''),
      correctAnswer: q.correctAnswer || '',
      explanation: q.explanation || '',
      tags: Array.isArray(q.tags) ? q.tags.join(',') : (typeof q.tags === 'string' ? q.tags : ''),
    });
    setShowQForm(true);
  };

  const saveQ = async () => {
    setQSaving(true);
    try {
      const method = editQId ? 'PUT' : 'POST';
      const url = editQId ? `${API_BASE}/exams/teacher/questions/${editQId}` : `${API_BASE}/exams/teacher/questions`;
      const body: Record<string, any> = { ...qForm };
      body.questionType = body.type;
      delete body.type;
      body.marks = Number(body.marks);
      if (body.questionType !== 'MCQ') delete body.options;
      if (body.questionType !== 'MCQ' && body.questionType !== 'TRUE_FALSE') delete body.correctAnswer;
      if (body.tags) body.tags = body.tags.split(',').map((t: string) => t.trim()).filter(Boolean).join(',');
      body.difficulty = body.difficulty || 'MEDIUM';
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(body) });
      const json = await res.json();
      if (json.success) { toast.success(editQId ? 'Question updated' : 'Question created'); setShowQForm(false); window.location.reload(); }
      else toast.error(json.message || json.error || 'Save failed');
    } catch { toast.error('Save failed'); } finally { setQSaving(false); }
  };

  const deleteQ = async (id: string) => {
    if (!confirm('Delete this question?')) return;
    try {
      const res = await fetch(`${API_BASE}/exams/teacher/questions/${id}`, { method: 'DELETE', credentials: 'include' });
      const json = await res.json();
      if (json.success) { toast.success('Question deleted'); window.location.reload(); }
      else toast.error(json.message || 'Delete failed');
    } catch { toast.error('Delete failed'); }
  };

  const openViewQ = (q: Question) => { setViewQ(q); setShowViewQ(true); };

  // --- Exams ---
  const fetchExams = async () => {
    setELoading(true);
    try {
      const q = buildQuery({ search: eSearch, status: eStatusFilter, subjectId: eSubjectFilter, page: ePage, limit: eLimit, sortBy: 'createdAt', sortOrder: 'desc' });
      const res = await fetch(`${API_BASE}/exams/teacher/exams?${q}`, { credentials: 'include' });
      const json = await res.json();
      if (json.success) { setExams(json.data || []); if (json.meta) setEMeta(json.meta); }
    } catch { toast.error('Failed to load exams'); } finally { setELoading(false); }
  };

  const fetchEAnalytics = async () => {
    try {
      const [eRes, aRes] = await Promise.all([
        fetch(`${API_BASE}/exams/teacher/exams?limit=200`, { credentials: 'include' }).then(r => r.json()),
        fetch(`${API_BASE}/exams/admin/analytics`, { credentials: 'include' }).then(r => r.json()),
      ]);
      const exams = eRes.data || [];
      setEAnalytics({
        total: exams.length,
        draft: exams.filter((e: any) => e.status === 'DRAFT').length,
        published: exams.filter((e: any) => e.status === 'PUBLISHED' || e.status === 'SCHEDULED').length,
        live: exams.filter((e: any) => e.status === 'LIVE' || e.status === 'COMPLETED').length,
        totalAttempts: aRes.data?.totalAttempts || 0,
      });
    } catch { /* ignore */ }
  };

  useEffect(() => { if (activeTab === 'exams') fetchExams(); }, [activeTab, eSearch, eStatusFilter, eSubjectFilter, ePage, eLimit]);
  useEffect(() => { if (activeTab === 'exams') fetchEAnalytics(); }, [activeTab]);

  const openCreateE = () => {
    setEditEId(null);
    setEForm({ title: '', subjectId: '', teacherId: '', batchId: '', duration: '60', totalMarks: '100', startDate: '', endDate: '', description: '', instructions: '', status: 'DRAFT' });
    setShowEForm(true);
  };

  const openEditE = (exam: Exam) => {
    setEditEId(exam.id);
    setEForm({
      title: exam.title,
      subjectId: exam.subject?.id || '',
      teacherId: exam.teacher?.id || '',
      batchId: exam.batch?.id || '',
      duration: String(exam.durationMinutes || '60'),
      totalMarks: String(exam.totalMarks),
      startDate: exam.startDate ? exam.startDate.split('T')[0] : '',
      endDate: exam.endDate ? exam.endDate.split('T')[0] : '',
      description: exam.description || '',
      instructions: exam.instructions || '',
      status: exam.status,
    });
    setShowEForm(true);
  };

  const saveE = async () => {
    setESaving(true);
    try {
      const method = editEId ? 'PUT' : 'POST';
      const url = editEId ? `${API_BASE}/exams/teacher/exams/${editEId}` : `${API_BASE}/exams/teacher/exams`;
      const body: Record<string, any> = { ...eForm };
      body.durationMinutes = Number(body.duration);
      delete body.duration;
      body.totalMarks = Number(body.totalMarks);
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(body) });
      const json = await res.json();
      if (json.success) { toast.success(editEId ? 'Exam updated' : 'Exam created'); setShowEForm(false); window.location.reload(); }
      else toast.error(json.message || json.error || 'Save failed');
    } catch { toast.error('Save failed'); } finally { setESaving(false); }
  };

  const deleteE = async (id: string) => {
    if (!confirm('Delete this exam?')) return;
    try {
      const res = await fetch(`${API_BASE}/exams/teacher/exams/${id}`, { method: 'DELETE', credentials: 'include' });
      const json = await res.json();
      if (json.success) { toast.success('Exam deleted'); window.location.reload(); }
      else toast.error(json.message || 'Delete failed');
    } catch { toast.error('Delete failed'); }
  };

  const publishE = async (id: string) => {
    try {
      const res = await fetch(`${API_BASE}/exams/teacher/exams/${id}/publish`, { method: 'POST', credentials: 'include' });
      const json = await res.json();
      if (json.success) { toast.success('Exam published'); window.location.reload(); }
      else toast.error(json.message || json.error || 'Publish failed');
    } catch { toast.error('Publish failed'); }
  };

  const openViewE = async (exam: Exam) => {
    try {
      const res = await fetch(`${API_BASE}/exams/teacher/exams/${exam.id}`, { credentials: 'include' });
      const json = await res.json();
      if (json.success) { setViewExam(json.data || exam); setShowViewE(true); }
      else setViewExam(exam);
    } catch { setViewExam(exam); setShowViewE(true); }
  };

  // --- Add Questions to Exam ---
  const openAddQ = async (exam: Exam) => {
    setAddQExamId(exam.id);
    setAddQExamTitle(exam.title);
    setSelectedQIds([]);
    setAqSubjectFilter('');
    setAqTypeFilter('ALL');
    setShowAddQ(true);
    setAqLoading(true);
    try {
      const [qRes, examRes] = await Promise.all([
        fetch(`${API_BASE}/exams/teacher/questions?limit=500`, { credentials: 'include' }),
        fetch(`${API_BASE}/exams/teacher/exams/${exam.id}`, { credentials: 'include' }),
      ]);
      const qJson = await qRes.json();
      const examJson = await examRes.json();
      if (qJson.success) setAvailableQs(normalizeQuestions(qJson.data));
      if (examJson.success) {
        const eq = examJson.data?.questions || [];
        setSelectedQIds(eq.map((q: any) => q.id));
      }
    } catch { toast.error('Failed to load questions'); } finally { setAqLoading(false); }
  };

  const fetchAvailableQs = async () => {
    if (!addQExamId) return;
    setAqLoading(true);
    try {
      const q = buildQuery({ subjectId: aqSubjectFilter, questionType: aqTypeFilter, limit: 500 });
      const res = await fetch(`${API_BASE}/exams/teacher/questions?${q}`, { credentials: 'include' });
      const json = await res.json();
      if (json.success) setAvailableQs(normalizeQuestions(json.data));
    } catch { toast.error('Failed to load questions'); } finally { setAqLoading(false); }
  };

  const toggleQSelection = (qId: string) => {
    setSelectedQIds((prev) => prev.includes(qId) ? prev.filter((id) => id !== qId) : [...prev, qId]);
  };

  const saveAddQ = async () => {
    if (!addQExamId) return;
    try {
      for (const qId of selectedQIds) {
        await fetch(`${API_BASE}/exams/teacher/exams/${addQExamId}/questions/${qId}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include' });
      }
      toast.success('Questions updated'); setShowAddQ(false); window.location.reload();
    } catch { toast.error('Failed to update questions'); }
  };

  const removeQuestionFromExam = async (examId: string, questionId: string) => {
    if (!confirm('Remove this question from the exam?')) return;
    try {
      const res = await fetch(`${API_BASE}/exams/teacher/exams/${examId}/questions/${questionId}`, { method: 'DELETE', credentials: 'include' });
      const json = await res.json();
      if (json.success) { toast.success('Question removed'); window.location.reload(); }
      else toast.error(json.message || 'Failed to remove question');
    } catch { toast.error('Failed to remove question'); }
  };

  // --- Render ---
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-foreground/15 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="editorial-kicker text-brass flex items-center gap-2">
            <span className="inline-block h-px w-5 bg-brass" aria-hidden="true" />
            <span>Academic assessments · Papers</span>
          </p>
          <h1 className="font-display text-[30px] font-medium leading-[1.1] tracking-[-0.025em] text-foreground sm:text-[34px]">
            Examination management
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {activeTab === 'questions' && (
            <Button size="sm" onClick={openCreateQ}><Plus className="h-4 w-4" />Add Question</Button>
          )}
          {activeTab === 'exams' && (
            <Button size="sm" onClick={openCreateE}><Plus className="h-4 w-4" />Add Exam</Button>
          )}
        </div>
      </div>

      <div className="flex gap-6 overflow-x-auto border-b border-border">
        <button
          className={`inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 pb-2.5 font-mono text-[11.5px] uppercase tracking-[0.08em] transition-colors ${activeTab === 'questions' ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
          onClick={() => setActiveTab('questions')}
        >
          <FileQuestion className="h-3.5 w-3.5" />Question Bank
        </button>
        <button
          className={`inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 pb-2.5 font-mono text-[11.5px] uppercase tracking-[0.08em] transition-colors ${activeTab === 'exams' ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
          onClick={() => setActiveTab('exams')}
        >
          <List className="h-3.5 w-3.5" />Exams
        </button>
      </div>

      {/* Question Bank Tab */}
      {activeTab === 'questions' && (
        <>
          {qAnalytics && (
            <div className="grid grid-cols-2 divide-x divide-y divide-border rounded-sm border border-border bg-card sm:grid-cols-3 lg:grid-cols-5 lg:divide-y-0">
              {[
                { label: 'Total questions', value: qAnalytics.totalQuestions },
                { label: 'MCQ', value: qAnalytics.mcqCount },
                { label: 'True / False', value: qAnalytics.trueFalseCount },
                { label: 'Short answer', value: qAnalytics.shortAnswerCount },
                { label: 'Long answer', value: qAnalytics.longAnswerCount },
              ].map((item) => (
                <div key={item.label} className="flex flex-col justify-between gap-2 px-4 py-3.5">
                  <span className="editorial-kicker text-muted-foreground">{item.label}</span>
                  <p className="font-display text-[28px] font-medium leading-none tabular-nums text-foreground">{item.value ?? 0}</p>
                </div>
              ))}
            </div>
          )}

          <Card>
            <CardHeader className="pb-3"><CardTitle>Filters</CardTitle></CardHeader>
            <CardContent>
              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-4">
                <div className="w-full sm:flex-1 sm:min-w-[200px]"><Input placeholder="Search questions..." value={qSearch} onChange={(e) => { setQSearch(e.target.value); setQPage(1); }} /></div>
                <Select value={qSubjectFilter} onValueChange={(v) => { setQSubjectFilter(v === '__NONE__' ? '' : v); setQPage(1); }}>
                  <SelectTrigger className="w-full sm:w-[180px]"><SelectValue placeholder="Subject" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__NONE__">All Subjects</SelectItem>
                    {subjects.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={qTypeFilter} onValueChange={(v) => { setQTypeFilter(v); setQPage(1); }}>
                  <SelectTrigger className="w-full sm:w-[150px]"><SelectValue placeholder="Type" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Types</SelectItem>
                    {QUESTION_TYPES.map((t) => <SelectItem key={t} value={t}>{t.replace('_', ' ')}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={qDifficultyFilter} onValueChange={(v) => { setQDifficultyFilter(v); setQPage(1); }}>
                  <SelectTrigger className="w-full sm:w-[150px]"><SelectValue placeholder="Difficulty" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Difficulties</SelectItem>
                    {DIFFICULTY_LEVELS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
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
                    <TableHead>Question Text</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Difficulty</TableHead>
                    <TableHead>Subject</TableHead>
                    <TableHead>Marks</TableHead>
                    <TableHead>Tags</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {qLoading ? (
                    <TableRow><TableCell colSpan={7} className="text-center py-8"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></TableCell></TableRow>
                  ) : questions.length === 0 ? (
                    <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No questions found</TableCell></TableRow>
                  ) : questions.map((q) => (
                    <TableRow key={q.id}>
                      <TableCell className="max-w-[300px] truncate font-medium">{q.questionText.length > 80 ? q.questionText.substring(0, 80) + '...' : q.questionText}</TableCell>
                      <TableCell><Badge className={questionTypeColors[q.type] || ''}>{q.type?.replace('_', ' ')}</Badge></TableCell>
                      <TableCell><Badge className={difficultyColors[q.difficulty] || ''}>{q.difficulty}</Badge></TableCell>
                      <TableCell>{q.subject?.name}</TableCell>
                      <TableCell>{q.marks}</TableCell>
                      <TableCell className="max-w-[150px] truncate text-sm text-muted-foreground">{getTags(q.tags) || '-'}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="sm" onClick={() => openViewQ(q)}><Eye className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="sm" onClick={() => openEditQ(q)}><Pencil className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="sm" onClick={() => deleteQ(q.id)}><Trash2 className="h-4 w-4" /></Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {qMeta.totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-muted-foreground">Showing {(qMeta.page - 1) * qMeta.limit + 1}-{Math.min(qMeta.page * qMeta.limit, qMeta.total)} of {qMeta.total}</p>
              <div className="flex flex-wrap gap-2 items-center">
                <Select value={String(qLimit)} onValueChange={(v) => { setQLimit(Number(v)); setQPage(1); }}>
                  <SelectTrigger className="w-[80px]"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="20">20</SelectItem>
                    <SelectItem value="50">50</SelectItem>
                    <SelectItem value="100">100</SelectItem>
                  </SelectContent>
                </Select>
                <Button variant="outline" size="sm" disabled={qPage <= 1} onClick={() => setQPage(qPage - 1)}>Prev</Button>
                <Button variant="outline" size="sm" disabled={qPage >= qMeta.totalPages} onClick={() => setQPage(qPage + 1)}>Next</Button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Exams Tab */}
      {activeTab === 'exams' && (
        <>
          {eAnalytics && (
            <div className="grid grid-cols-2 divide-x divide-y divide-border rounded-sm border border-border bg-card sm:grid-cols-3 lg:grid-cols-5 lg:divide-y-0">
              {[
                { label: 'Total exams', value: eAnalytics.totalExams },
                { label: 'Draft', value: eAnalytics.draftCount },
                { label: 'Published / Scheduled', value: eAnalytics.publishedScheduledCount },
                { label: 'Live / Completed', value: eAnalytics.liveCompletedCount },
                { label: 'Total attempts', value: eAnalytics.totalAttempts },
              ].map((item) => (
                <div key={item.label} className="flex flex-col justify-between gap-2 px-4 py-3.5">
                  <span className="editorial-kicker text-muted-foreground">{item.label}</span>
                  <p className="font-display text-[28px] font-medium leading-none tabular-nums text-foreground">{item.value ?? 0}</p>
                </div>
              ))}
            </div>
          )}

          <Card>
            <CardHeader className="pb-3"><CardTitle>Filters</CardTitle></CardHeader>
            <CardContent>
              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-4">
                <div className="w-full sm:flex-1 sm:min-w-[200px]"><Input placeholder="Search exams..." value={eSearch} onChange={(e) => { setESearch(e.target.value); setEPage(1); }} /></div>
                <Select value={eStatusFilter} onValueChange={(v) => { setEStatusFilter(v); setEPage(1); }}>
                  <SelectTrigger className="w-full sm:w-[150px]"><SelectValue placeholder="Status" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Statuses</SelectItem>
                    {EXAM_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={eSubjectFilter} onValueChange={(v) => { setESubjectFilter(v === '__NONE__' ? '' : v); setEPage(1); }}>
                  <SelectTrigger className="w-full sm:w-[180px]"><SelectValue placeholder="Subject" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__NONE__">All Subjects</SelectItem>
                    {subjects.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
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
                    <TableHead>Duration</TableHead>
                    <TableHead>Marks</TableHead>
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
                    <TableRow><TableCell colSpan={12} className="text-center py-8"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></TableCell></TableRow>
                  ) : exams.length === 0 ? (
                    <TableRow><TableCell colSpan={12} className="text-center py-8 text-muted-foreground">No exams found</TableCell></TableRow>
                  ) : exams.map((exam) => (
                    <TableRow key={exam.id}>
                      <TableCell className="font-medium">{exam.title}</TableCell>
                      <TableCell>{exam.subject?.name}</TableCell>
                      <TableCell>{exam.batch?.name}</TableCell>
                      <TableCell>{exam.teacher?.firstName} {exam.teacher?.lastName}</TableCell>
                       <TableCell>{exam.durationMinutes} min</TableCell>
                      <TableCell>{exam.totalMarks}</TableCell>
                      <TableCell>{exam.startDate ? formatDate(exam.startDate) : '-'}</TableCell>
                      <TableCell>{exam.endDate ? formatDate(exam.endDate) : '-'}</TableCell>
                      <TableCell><Badge className={examStatusColors[exam.status] || ''}>{exam.status}</Badge></TableCell>
                      <TableCell>{exam._count?.questions ?? exam.questions?.length ?? 0}</TableCell>
                      <TableCell>{exam._count?.attempts ?? 0}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="sm" onClick={() => openViewE(exam)}><Eye className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="sm" onClick={() => openEditE(exam)}><Pencil className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="sm" onClick={() => openAddQ(exam)}><BookOpen className="h-4 w-4" /></Button>
                          {exam.status === 'DRAFT' && <Button variant="ghost" size="sm" onClick={() => publishE(exam.id)}><CheckCircle className="h-4 w-4" /></Button>}
                          <Button variant="ghost" size="sm" onClick={() => deleteE(exam.id)}><Trash2 className="h-4 w-4" /></Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {eMeta.totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-muted-foreground">Showing {(eMeta.page - 1) * eMeta.limit + 1}-{Math.min(eMeta.page * eMeta.limit, eMeta.total)} of {eMeta.total}</p>
              <div className="flex flex-wrap gap-2 items-center">
                <Select value={String(eLimit)} onValueChange={(v) => { setELimit(Number(v)); setEPage(1); }}>
                  <SelectTrigger className="w-[80px]"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="20">20</SelectItem>
                    <SelectItem value="50">50</SelectItem>
                    <SelectItem value="100">100</SelectItem>
                  </SelectContent>
                </Select>
                <Button variant="outline" size="sm" disabled={ePage <= 1} onClick={() => setEPage(ePage - 1)}>Prev</Button>
                <Button variant="outline" size="sm" disabled={ePage >= eMeta.totalPages} onClick={() => setEPage(ePage + 1)}>Next</Button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Question Create/Edit Dialog */}
      <Dialog open={showQForm} onOpenChange={setShowQForm}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editQId ? 'Edit' : 'Create'} Question</DialogTitle><DialogDescription>Fill in the question details</DialogDescription></DialogHeader>
          <div className="grid gap-4">
            <div><Label>Question Text *</Label><Textarea value={qForm.questionText || ''} onChange={(e) => setQForm({ ...qForm, questionText: e.target.value })} /></div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-2">
              <div><Label>Type *</Label>
                <Select value={qForm.type || 'MCQ'} onValueChange={(v) => setQForm({ ...qForm, type: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {QUESTION_TYPES.map((t) => <SelectItem key={t} value={t}>{t.replace('_', ' ')}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Difficulty *</Label>
                <Select value={qForm.difficulty || 'MEDIUM'} onValueChange={(v) => setQForm({ ...qForm, difficulty: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {DIFFICULTY_LEVELS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Marks *</Label><Input type="number" value={qForm.marks || '1'} onChange={(e) => setQForm({ ...qForm, marks: e.target.value })} /></div>
            </div>
            <div><Label>Subject *</Label>
              <Select value={qForm.subjectId || ''} onValueChange={(v) => setQForm({ ...qForm, subjectId: v })}>
                <SelectTrigger><SelectValue placeholder="Select subject" /></SelectTrigger>
                <SelectContent>
                  {subjects.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div><Label>Teacher *</Label>
              <Select value={qForm.teacherId || ''} onValueChange={(v) => setQForm({ ...qForm, teacherId: v })}>
                <SelectTrigger><SelectValue placeholder="Select teacher" /></SelectTrigger>
                <SelectContent>
                  {teachers.map((t: any) => <SelectItem key={t.id} value={t.id}>{t.firstName} {t.lastName}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            {(qForm.type === 'MCQ') && (
              <div><Label>Options (JSON) *</Label><Textarea value={qForm.options || ''} onChange={(e) => setQForm({ ...qForm, options: e.target.value })} placeholder='e.g. ["Option A", "Option B", "Option C", "Option D"]' /></div>
            )}
            {(qForm.type === 'MCQ' || qForm.type === 'TRUE_FALSE') && (
              <div><Label>Correct Answer *</Label><Input value={qForm.correctAnswer || ''} onChange={(e) => setQForm({ ...qForm, correctAnswer: e.target.value })} placeholder={qForm.type === 'TRUE_FALSE' ? 'true or false' : ''} /></div>
            )}
            <div><Label>Explanation</Label><Textarea value={qForm.explanation || ''} onChange={(e) => setQForm({ ...qForm, explanation: e.target.value })} /></div>
            <div><Label>Tags</Label><Input value={qForm.tags || ''} onChange={(e) => setQForm({ ...qForm, tags: e.target.value })} placeholder="Comma separated" /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowQForm(false)}>Cancel</Button>
            <Button onClick={saveQ} disabled={qSaving}>{qSaving ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Question View Dialog */}
      <Dialog open={showViewQ} onOpenChange={setShowViewQ}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Question Details</DialogTitle></DialogHeader>
          {viewQ && (
            <div className="grid gap-3">
              <div><Label>Question Text</Label><p className="text-sm whitespace-pre-wrap">{viewQ.questionText}</p></div>
              <div className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-3">
                <div><Label>Type</Label><p><Badge className={questionTypeColors[viewQ.type] || ''}>{viewQ.type?.replace('_', ' ')}</Badge></p></div>
                <div><Label>Difficulty</Label><p><Badge className={difficultyColors[viewQ.difficulty] || ''}>{viewQ.difficulty}</Badge></p></div>
                <div><Label>Marks</Label><p>{viewQ.marks}</p></div>
              </div>
              <div><Label>Subject</Label><p className="text-sm">{viewQ.subject?.name}</p></div>
              {viewQ.type === 'MCQ' && viewQ.options && (
                <div><Label>Options</Label><pre className="whitespace-pre-wrap rounded-sm border border-border bg-secondary/50 p-2.5 font-mono text-[12px]">{typeof viewQ.options === 'string' ? viewQ.options : JSON.stringify(viewQ.options, null, 2)}</pre></div>
              )}
              {viewQ.correctAnswer && <div><Label>Correct Answer</Label><p className="text-sm font-medium text-pine-700 dark:text-pine-300">{viewQ.correctAnswer}</p></div>}
              {viewQ.explanation && <div><Label>Explanation</Label><p className="text-sm whitespace-pre-wrap text-muted-foreground">{viewQ.explanation}</p></div>}
              {getTags(viewQ.tags) && <div><Label>Tags</Label><p className="text-sm text-muted-foreground">{getTags(viewQ.tags)}</p></div>}
            </div>
          )}
          <DialogFooter><Button variant="outline" onClick={() => setShowViewQ(false)}>Close</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Exam Create/Edit Dialog */}
      <Dialog open={showEForm} onOpenChange={setShowEForm}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editEId ? 'Edit' : 'Create'} Exam</DialogTitle><DialogDescription>Fill in the exam details</DialogDescription></DialogHeader>
          <div className="grid gap-4">
            <div><Label>Title *</Label><Input value={eForm.title || ''} onChange={(e) => setEForm({ ...eForm, title: e.target.value })} /></div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-2">
              <div><Label>Subject *</Label>
                <Select value={eForm.subjectId || ''} onValueChange={(v) => setEForm({ ...eForm, subjectId: v })}>
                  <SelectTrigger><SelectValue placeholder="Subject" /></SelectTrigger>
                  <SelectContent>{subjects.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Teacher *</Label>
                <Select value={eForm.teacherId || ''} onValueChange={(v) => setEForm({ ...eForm, teacherId: v })}>
                  <SelectTrigger><SelectValue placeholder="Teacher" /></SelectTrigger>
                  <SelectContent>{teachers.map((t: any) => <SelectItem key={t.id} value={t.id}>{t.firstName} {t.lastName}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Batch *</Label>
                <Select value={eForm.batchId || ''} onValueChange={(v) => setEForm({ ...eForm, batchId: v })}>
                  <SelectTrigger><SelectValue placeholder="Batch" /></SelectTrigger>
                  <SelectContent>{batches.map((b) => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-2">
              <div><Label>Duration (min) *</Label><Input type="number" value={eForm.duration || '60'} onChange={(e) => setEForm({ ...eForm, duration: e.target.value })} /></div>
              <div><Label>Total Marks *</Label><Input type="number" value={eForm.totalMarks || '100'} onChange={(e) => setEForm({ ...eForm, totalMarks: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-2">
              <div><Label>Start Date *</Label><Input type="date" value={eForm.startDate || ''} onChange={(e) => setEForm({ ...eForm, startDate: e.target.value })} /></div>
              <div><Label>End Date *</Label><Input type="date" value={eForm.endDate || ''} onChange={(e) => setEForm({ ...eForm, endDate: e.target.value })} /></div>
            </div>
            <div><Label>Description</Label><Textarea value={eForm.description || ''} onChange={(e) => setEForm({ ...eForm, description: e.target.value })} /></div>
            <div><Label>Instructions</Label><Textarea value={eForm.instructions || ''} onChange={(e) => setEForm({ ...eForm, instructions: e.target.value })} /></div>
            <div><Label>Status</Label>
              <Select value={eForm.status || 'DRAFT'} onValueChange={(v) => setEForm({ ...eForm, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {EXAM_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEForm(false)}>Cancel</Button>
            <Button onClick={saveE} disabled={eSaving}>{eSaving ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Exam View Dialog */}
      <Dialog open={showViewE} onOpenChange={setShowViewE}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{viewExam?.title}</DialogTitle></DialogHeader>
          {viewExam && (
            <div className="grid gap-4">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                <div><Label>Subject</Label><p>{viewExam.subject?.name}</p></div>
                <div><Label>Batch</Label><p>{viewExam.batch?.name}</p></div>
                <div><Label>Teacher</Label><p>{viewExam.teacher?.firstName} {viewExam.teacher?.lastName}</p></div>
                <div><Label>Duration</Label><p>{viewExam.durationMinutes} min</p></div>
                <div><Label>Total Marks</Label><p>{viewExam.totalMarks}</p></div>
                <div><Label>Status</Label><Badge className={examStatusColors[viewExam.status] || ''}>{viewExam.status}</Badge></div>
                <div><Label>Start Date</Label><p>{viewExam.startDate ? formatDate(viewExam.startDate) : '-'}</p></div>
                <div><Label>End Date</Label><p>{viewExam.endDate ? formatDate(viewExam.endDate) : '-'}</p></div>
              </div>
              {viewExam.description && <div><Label>Description</Label><p className="text-sm whitespace-pre-wrap">{viewExam.description}</p></div>}
              {viewExam.instructions && <div><Label>Instructions</Label><p className="text-sm whitespace-pre-wrap">{viewExam.instructions}</p></div>}
              <div><Label>Questions ({viewExam.questions?.length || 0})</Label>
                {(!viewExam.questions || viewExam.questions.length === 0) ? (
                  <p className="text-sm text-muted-foreground">No questions added yet</p>
                ) : (
                  <div className="max-h-60 overflow-y-auto rounded-sm border border-border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>#</TableHead>
                          <TableHead>Question</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Marks</TableHead>
                          <TableHead className="text-right">Action</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {viewExam.questions.map((q, i) => (
                          <TableRow key={q.id}>
                            <TableCell>{i + 1}</TableCell>
                            <TableCell className="max-w-[300px] truncate">{q.questionText.length > 60 ? q.questionText.substring(0, 60) + '...' : q.questionText}</TableCell>
                            <TableCell><Badge className={questionTypeColors[q.type] || ''}>{q.type?.replace('_', ' ')}</Badge></TableCell>
                            <TableCell>{q.marks}</TableCell>
                            <TableCell className="text-right">
                              <Button variant="ghost" size="sm" onClick={() => removeQuestionFromExam(viewExam.id, q.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
            </div>
          )}
          <DialogFooter><Button variant="outline" onClick={() => setShowViewE(false)}>Close</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Questions to Exam Dialog */}
      <Dialog open={showAddQ} onOpenChange={setShowAddQ}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Add Questions</DialogTitle><DialogDescription>{addQExamTitle}</DialogDescription></DialogHeader>
          <div className="flex flex-wrap gap-2 mb-4">
            <div className="flex-1 min-w-[180px]">
              <Select value={aqSubjectFilter} onValueChange={(v) => { setAqSubjectFilter(v === '__NONE__' ? '' : v); fetchAvailableQs(); }}>
                <SelectTrigger><SelectValue placeholder="Subject" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__NONE__">All Subjects</SelectItem>
                  {subjects.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="w-[150px]">
              <Select value={aqTypeFilter} onValueChange={(v) => { setAqTypeFilter(v); fetchAvailableQs(); }}>
                <SelectTrigger><SelectValue placeholder="Type" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Types</SelectItem>
                  {QUESTION_TYPES.map((t) => <SelectItem key={t} value={t}>{t.replace('_', ' ')}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <Button variant="outline" size="sm" onClick={fetchAvailableQs}><Search className="h-4 w-4 mr-1" />Refresh</Button>
          </div>
          <p className="text-sm text-muted-foreground mb-2">{selectedQIds.length} question(s) selected</p>
          {aqLoading ? (
            <div className="py-8"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></div>
          ) : (
            <div className="max-h-64 overflow-y-auto rounded-sm border border-border">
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
                  {availableQs.length === 0 ? (
                    <TableRow><TableCell colSpan={5} className="text-center py-4 text-muted-foreground">No questions found</TableCell></TableRow>
                  ) : availableQs.map((q) => (
                    <TableRow key={q.id}>
                      <TableCell>
                        <input type="checkbox" className="h-4 w-4" checked={selectedQIds.includes(q.id)} onChange={() => toggleQSelection(q.id)} />
                      </TableCell>
                      <TableCell className="max-w-[300px] truncate">{q.questionText.length > 60 ? q.questionText.substring(0, 60) + '...' : q.questionText}</TableCell>
                      <TableCell><Badge className={questionTypeColors[q.type] || ''}>{q.type?.replace('_', ' ')}</Badge></TableCell>
                      <TableCell><Badge className={difficultyColors[q.difficulty] || ''}>{q.difficulty}</Badge></TableCell>
                      <TableCell>{q.marks}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddQ(false)}>Cancel</Button>
            <Button onClick={saveAddQ} disabled={selectedQIds.length === 0}>Save Questions</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
