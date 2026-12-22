import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../../components/ui/dialog';
import { ChevronLeft, ChevronRight, Clock, AlertTriangle, Loader2, Flag } from 'lucide-react';
import toast from 'react-hot-toast';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

interface Option {
  id: string;
  text: string;
}

interface Question {
  id: string;
  questionNumber: number;
  questionText: string;
  questionType: 'MCQ' | 'TRUE_FALSE' | 'SHORT_ANSWER' | 'LONG_ANSWER';
  options?: Option[];
  marks: number;
}

interface ExamData {
  id: string;
  title: string;
  totalMarks: number;
  durationMinutes: number;
  startDate: string;
  endDate: string;
  questions: Question[];
}

const ANSWER_STATES = {
  NOT_VISITED: 'NOT_VISITED',
  NOT_ANSWERED: 'NOT_ANSWERED',
  ANSWERED: 'ANSWERED',
  MARKED_FOR_REVIEW: 'MARKED_FOR_REVIEW',
  ANSWERED_AND_MARKED: 'ANSWERED_AND_MARKED',
} as const;

export default function ExamAttemptPage() {
  const { id: examId } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [exam, setExam] = useState<ExamData | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [answerStates, setAnswerStates] = useState<Record<string, string>>({});
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [violationCount, setViolationCount] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSubmitDialog, setShowSubmitDialog] = useState(false);
  const [showTimeUp, setShowTimeUp] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'saving' | 'saved' | ''>('');
  const [initialized, setInitialized] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(true);

  const isSubmittingRef = useRef(false);
  const violationCountRef = useRef(0);
  const answersRef = useRef(answers);
  const answerStatesRef = useRef(answerStates);
  const initializedRef = useRef(false);

  useEffect(() => { answersRef.current = answers; }, [answers]);
  useEffect(() => { answerStatesRef.current = answerStates; }, [answerStates]);
  useEffect(() => { violationCountRef.current = violationCount; }, [violationCount]);
  useEffect(() => { isSubmittingRef.current = isSubmitting; }, [isSubmitting]);
  useEffect(() => { initializedRef.current = initialized; }, [initialized]);

  const handleSave = useRef(async () => {
    if (!examId || isSubmittingRef.current) return;
    setSaveStatus('saving');
    try {
      const answersPayload = Object.entries(answersRef.current)
        .filter(([, val]) => val !== '')
        .map(([questionId, answer]) => ({
          questionId,
          answer,
          answerState: answerStatesRef.current[questionId] || ANSWER_STATES.NOT_ANSWERED,
        }));
      const res = await fetch(`${API_BASE}/exams/student/exams/${examId}/save`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ answers: answersPayload }),
      });
      const json = await res.json();
      if (json.success) setSaveStatus('saved');
    } catch {
      // silent
    } finally {
      setTimeout(() => setSaveStatus(''), 2000);
    }
  });

  const performSubmit = useRef(async () => {
    if (!examId || isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setIsSubmitting(true);
    try {
      const answersPayload = Object.entries(answersRef.current).map(([questionId, answer]) => ({
        questionId,
        answer,
        answerState: answerStatesRef.current[questionId] || ANSWER_STATES.NOT_ANSWERED,
      }));
      const res = await fetch(`${API_BASE}/exams/student/exams/${examId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ answers: answersPayload }),
      });
      const json = await res.json();
      if (json.success) {
        toast.success('Exam submitted successfully');
        navigate('/student/exams');
      } else {
        toast.error(json.message || 'Failed to submit');
        setIsSubmitting(false);
        isSubmittingRef.current = false;
      }
    } catch {
      toast.error('Failed to submit exam');
      setIsSubmitting(false);
      isSubmittingRef.current = false;
    }
  });

  const handleAntiCheatEvent = useRef(async (eventType: string, details: string) => {
    const newCount = violationCountRef.current + 1;
    setViolationCount(newCount);
    if (newCount >= 3 && !isSubmittingRef.current) {
      setShowTimeUp(true);
      performSubmit.current();
      return;
    }
    if (!examId) return;
    try {
      await fetch(`${API_BASE}/exams/student/exams/${examId}/anti-cheat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ eventType, details }),
      });
    } catch {
      // silent
    }
  });

  useEffect(() => {
    const init = async () => {
      if (!examId) return;
      setLoading(true);
      try {
        const [examRes, startRes] = await Promise.all([
          fetch(`${API_BASE}/exams/student/exams/${examId}`, { credentials: 'include' }),
          fetch(`${API_BASE}/exams/student/exams/${examId}/start`, { method: 'POST', credentials: 'include' }),
        ]);
        const examJson = await examRes.json();
        const startJson = await startRes.json();

        if (examJson.success && examJson.data) {
          setExam(examJson.data);
          const initialStates: Record<string, string> = {};
          const initialAnswers: Record<string, string> = {};
          if (examJson.data.questions) {
            examJson.data.questions.forEach((q: Question) => {
              initialStates[q.id] = ANSWER_STATES.NOT_VISITED;
              initialAnswers[q.id] = '';
            });
          }
          setAnswerStates(initialStates);
          setAnswers(initialAnswers);
        } else {
          toast.error('Failed to load exam');
          navigate('/student/exams');
          return;
        }

        if (startJson.success && startJson.data) {
          const startedAt = new Date(startJson.data.startedAt).getTime();
          const durationMs = (examJson.data.durationMinutes || 0) * 60 * 1000;
          const endTime = startedAt + durationMs;
          const remaining = Math.max(0, Math.floor((endTime - Date.now()) / 1000));
          setRemainingSeconds(remaining);
          setInitialized(true);
          initializedRef.current = true;
        } else {
          toast.error(startJson.message || 'Failed to start exam');
          navigate('/student/exams');
        }
      } catch {
        toast.error('Failed to load exam');
        navigate('/student/exams');
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [examId]);

  useEffect(() => {
    if (!initialized || remainingSeconds === null || remainingSeconds <= 0) return;
    const timer = setInterval(() => {
      setRemainingSeconds(prev => {
        if (prev === null || prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [initialized]);

  useEffect(() => {
    if (remainingSeconds !== null && remainingSeconds <= 0 && initialized && !isSubmittingRef.current) {
      setShowTimeUp(true);
      performSubmit.current();
    }
  }, [remainingSeconds, initialized]);

  useEffect(() => {
    if (!initialized || !examId) return;
    const autoSave = setInterval(() => {
      handleSave.current();
    }, 30000);
    return () => clearInterval(autoSave);
  }, [initialized, examId]);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden) handleAntiCheatEvent.current('visibility_change', 'Page hidden');
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  useEffect(() => {
    const handleBlur = () => {
      handleAntiCheatEvent.current('window_blur', 'Window lost focus');
    };
    window.addEventListener('blur', handleBlur);
    return () => window.removeEventListener('blur', handleBlur);
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      const fs = !!document.fullscreenElement;
      setIsFullscreen(fs);
      if (!fs) handleAntiCheatEvent.current('fullscreen_exit', 'Exited fullscreen mode');
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  useEffect(() => {
    if (!initialized) return;
    const timeout = setTimeout(() => {
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    }, 500);
    return () => clearTimeout(timeout);
  }, [initialized]);

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, []);

  const handleAnswerChange = (value: string) => {
    if (!exam || !exam.questions[currentIndex]) return;
    const q = exam.questions[currentIndex];
    setAnswers(prev => ({ ...prev, [q.id]: value }));
    setAnswerStates(prev => {
      const cur = prev[q.id];
      if (cur === ANSWER_STATES.NOT_VISITED || cur === ANSWER_STATES.NOT_ANSWERED || cur === ANSWER_STATES.MARKED_FOR_REVIEW) {
        return { ...prev, [q.id]: value ? ANSWER_STATES.ANSWERED : ANSWER_STATES.NOT_ANSWERED };
      }
      if (cur === ANSWER_STATES.ANSWERED_AND_MARKED && !value) {
        return { ...prev, [q.id]: ANSWER_STATES.MARKED_FOR_REVIEW };
      }
      return prev;
    });
  };

  const handleClearResponse = () => {
    if (!exam) return;
    const q = exam.questions[currentIndex];
    setAnswers(prev => ({ ...prev, [q.id]: '' }));
    setAnswerStates(prev => {
      const cur = prev[q.id];
      if (cur === ANSWER_STATES.ANSWERED) return { ...prev, [q.id]: ANSWER_STATES.NOT_ANSWERED };
      if (cur === ANSWER_STATES.ANSWERED_AND_MARKED) return { ...prev, [q.id]: ANSWER_STATES.MARKED_FOR_REVIEW };
      return prev;
    });
  };

  const handleMarkForReview = () => {
    if (!exam) return;
    const q = exam.questions[currentIndex];
    const hasAnswer = !!answers[q.id];
    setAnswerStates(prev => ({
      ...prev,
      [q.id]: hasAnswer ? ANSWER_STATES.ANSWERED_AND_MARKED : ANSWER_STATES.MARKED_FOR_REVIEW,
    }));
  };

  const handleSaveAndNext = () => {
    if (!exam) return;
    const q = exam.questions[currentIndex];
    if (answers[q.id]) {
      setAnswerStates(prev => {
        const cur = prev[q.id];
        if (cur === ANSWER_STATES.NOT_VISITED || cur === ANSWER_STATES.NOT_ANSWERED || cur === ANSWER_STATES.MARKED_FOR_REVIEW) {
          return { ...prev, [q.id]: ANSWER_STATES.ANSWERED };
        }
        return prev;
      });
    }
    if (currentIndex < exam.questions.length - 1) {
      setCurrentIndex(prev => prev + 1);
    }
  };

  const handleQuestionClick = (index: number) => {
    if (!exam) return;
    const q = exam.questions[index];
    setAnswerStates(prev => {
      if (prev[q.id] === ANSWER_STATES.NOT_VISITED) {
        return { ...prev, [q.id]: ANSWER_STATES.NOT_ANSWERED };
      }
      return prev;
    });
    setCurrentIndex(index);
  };

  const handleNavigatePrev = () => {
    if (!exam) return;
    if (currentIndex > 0) {
      const q = exam.questions[currentIndex - 1];
      setAnswerStates(prev => {
        if (prev[q.id] === ANSWER_STATES.NOT_VISITED) {
          return { ...prev, [q.id]: ANSWER_STATES.NOT_ANSWERED };
        }
        return prev;
      });
      setCurrentIndex(prev => prev - 1);
    }
  };

  const handleConfirmSubmit = () => {
    setShowSubmitDialog(false);
    performSubmit.current();
  };

  const formatTime = (seconds: number): string => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const getPaletteColor = (state: string): string => {
    switch (state) {
      case ANSWER_STATES.NOT_VISITED:
        return 'bg-secondary/70 text-muted-foreground border border-border hover:border-foreground/30';
      case ANSWER_STATES.NOT_ANSWERED:
        return 'bg-oxblood-500/10 text-oxblood-600 dark:text-oxblood-300 border border-oxblood-500/40';
      case ANSWER_STATES.ANSWERED:
        return 'bg-pine-700 text-primary-foreground dark:bg-pine-500 dark:text-pine-950 border border-pine-700 dark:border-pine-500';
      case ANSWER_STATES.MARKED_FOR_REVIEW:
        return 'bg-brass-500/15 text-brass-700 dark:text-brass-300 border border-brass-500/45';
      case ANSWER_STATES.ANSWERED_AND_MARKED:
        return 'bg-brass-500 text-brass-100 dark:bg-brass-400 dark:text-pine-950 border border-brass-500 dark:border-brass-400';
      default:
        return 'bg-secondary/70 text-muted-foreground border border-border';
    }
  };

  const summary = {
    total: exam?.questions?.length || 0,
    answered: Object.values(answerStates).filter(s => s === ANSWER_STATES.ANSWERED || s === ANSWER_STATES.ANSWERED_AND_MARKED).length,
    notAnswered: Object.values(answerStates).filter(s => s === ANSWER_STATES.NOT_ANSWERED || s === ANSWER_STATES.NOT_VISITED).length,
    markedForReview: Object.values(answerStates).filter(s => s === ANSWER_STATES.MARKED_FOR_REVIEW || s === ANSWER_STATES.ANSWERED_AND_MARKED).length,
  };

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
        <p className="editorial-kicker text-muted-foreground">Preparing examination paper</p>
      </div>
    );
  }

  if (!exam || !initialized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <div className="max-w-sm rounded-sm border border-border bg-card p-6 text-center">
          <p className="font-display text-lg text-foreground">Unable to load examination paper</p>
          <p className="mt-1 text-sm text-muted-foreground">Return to your exams ledger and try again.</p>
        </div>
      </div>
    );
  }

  const currentQuestion = exam.questions?.[currentIndex];
  const isLowTime = remainingSeconds !== null && remainingSeconds < 300;
  const currentAnswer = currentQuestion ? answers[currentQuestion.id] || '' : '';
  const wordCount = currentAnswer.trim() ? currentAnswer.trim().split(/\s+/).length : 0;

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground lg:h-screen">
      <header className="z-10 flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-foreground/15 bg-card px-4 py-3 sm:px-6">
        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-2">
            <span className="editorial-kicker text-brass flex items-center gap-1.5">
              <span className="inline-block h-px w-4 bg-brass" aria-hidden="true" />
              Examination paper
            </span>
            {saveStatus === 'saving' && (
              <span className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-muted-foreground">
                Saving…
              </span>
            )}
            {saveStatus === 'saved' && (
              <span className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-pine-600 dark:text-pine-300">
                Saved
              </span>
            )}
          </div>
          <h1 className="truncate font-display text-[19px] font-medium leading-tight tracking-[-0.015em] text-foreground sm:text-[22px]">
            {exam.title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          {!isFullscreen && (
            <span className="inline-flex items-center gap-1 rounded-sm border border-oxblood-500/35 bg-oxblood-500/10 px-2 py-1 font-mono text-[10.5px] uppercase tracking-[0.06em] text-oxblood-600 dark:text-oxblood-300">
              <AlertTriangle className="h-3 w-3" /> Not fullscreen
            </span>
          )}
          {violationCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-sm border border-brass-500/40 bg-brass-500/10 px-2 py-1 font-mono text-[10.5px] uppercase tracking-[0.06em] text-brass-700 dark:text-brass-300 tabular-nums">
              <AlertTriangle className="h-3 w-3" /> Warnings {violationCount}/3
            </span>
          )}
          <div
            className={`flex items-center gap-2 rounded-sm border px-3 py-1.5 font-mono text-[15px] font-medium tabular-nums sm:text-[17px] ${
              isLowTime
                ? 'border-oxblood-500/45 bg-oxblood-500/10 text-oxblood-600 dark:text-oxblood-300'
                : 'border-border bg-background text-foreground'
            }`}
          >
            <Clock className={`h-4 w-4 ${isLowTime ? 'text-oxblood-600 dark:text-oxblood-300' : 'text-brass'}`} />
            <span>{remainingSeconds !== null ? formatTime(remainingSeconds) : '--:--:--'}</span>
          </div>
          <Button variant="default" size="sm" onClick={() => setShowSubmitDialog(true)} disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
            <span>{isSubmitting ? 'Submitting…' : 'Submit paper'}</span>
          </Button>
        </div>
      </header>

      <div className="flex flex-1 flex-col lg:flex-row lg:overflow-hidden">
        <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8 sm:py-10">
          {currentQuestion && (
            <article className="mx-auto max-w-[760px] rounded-sm border border-foreground/15 bg-card">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4 sm:px-8">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="editorial-kicker text-foreground">
                    Question {currentQuestion.questionNumber} of {exam.questions?.length}
                  </span>
                  <Badge variant="secondary">{currentQuestion.questionType.replace(/_/g, ' ')}</Badge>
                </div>
                <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-brass tabular-nums">
                  {currentQuestion.marks} {currentQuestion.marks === 1 ? 'mark' : 'marks'}
                </span>
              </div>

              <div className="space-y-7 px-6 py-7 sm:px-8 sm:py-9">
                <div className="font-display text-[21px] font-normal leading-[1.45] tracking-[-0.015em] text-foreground sm:text-[24px]">
                  {currentQuestion.questionText}
                </div>

                {currentQuestion.questionType === 'MCQ' && currentQuestion.options && (
                  <div className="space-y-2.5">
                    {currentQuestion.options.map((opt, idx) => {
                      const selected = answers[currentQuestion.id] === opt.text;
                      const letter = String.fromCharCode(65 + idx);
                      return (
                        <label
                          key={opt.id}
                          className={`group flex cursor-pointer items-start gap-3.5 rounded-sm border px-4 py-3.5 transition-colors ${
                            selected
                              ? 'border-primary bg-primary-soft/60'
                              : 'border-border bg-background/50 hover:border-foreground/30 hover:bg-secondary/50'
                          }`}
                        >
                          <input
                            type="radio"
                            name={`q-${currentQuestion.id}`}
                            value={opt.text}
                            checked={selected}
                            onChange={() => handleAnswerChange(opt.text)}
                            className="sr-only"
                          />
                          <span
                            className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-sm border font-mono text-[11px] font-medium ${
                              selected
                                ? 'border-primary bg-primary text-primary-foreground'
                                : 'border-border bg-card text-muted-foreground group-hover:border-foreground/35'
                            }`}
                          >
                            {letter}
                          </span>
                          <span className="text-[14.5px] leading-relaxed text-foreground">{opt.text}</span>
                        </label>
                      );
                    })}
                  </div>
                )}

                {currentQuestion.questionType === 'TRUE_FALSE' && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {['True', 'False'].map((val, idx) => {
                      const selected = answers[currentQuestion.id] === val;
                      return (
                        <label
                          key={val}
                          className={`group flex cursor-pointer items-center gap-3.5 rounded-sm border px-4 py-3.5 transition-colors ${
                            selected
                              ? 'border-primary bg-primary-soft/60'
                              : 'border-border bg-background/50 hover:border-foreground/30 hover:bg-secondary/50'
                          }`}
                        >
                          <input
                            type="radio"
                            name={`q-${currentQuestion.id}`}
                            value={val}
                            checked={selected}
                            onChange={() => handleAnswerChange(val)}
                            className="sr-only"
                          />
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-sm border font-mono text-[11px] font-medium ${
                              selected
                                ? 'border-primary bg-primary text-primary-foreground'
                                : 'border-border bg-card text-muted-foreground'
                            }`}
                          >
                            {idx === 0 ? 'T' : 'F'}
                          </span>
                          <span className="font-display text-[17px] text-foreground">{val}</span>
                        </label>
                      );
                    })}
                  </div>
                )}

                {currentQuestion.questionType === 'SHORT_ANSWER' && (
                  <div className="space-y-2">
                    <textarea
                      className="flex min-h-[140px] w-full rounded-sm border border-input bg-background/60 px-4 py-3 text-[14.5px] leading-relaxed text-foreground placeholder:text-muted-foreground/65 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                      value={answers[currentQuestion.id] || ''}
                      onChange={(e) => handleAnswerChange(e.target.value)}
                      placeholder="Write a concise response…"
                    />
                    <p className="text-right font-mono text-[11px] text-muted-foreground tabular-nums">
                      {wordCount} {wordCount === 1 ? 'word' : 'words'}
                    </p>
                  </div>
                )}

                {currentQuestion.questionType === 'LONG_ANSWER' && (
                  <div className="space-y-2">
                    <textarea
                      className="flex min-h-[300px] w-full rounded-sm border border-input bg-background/60 px-4 py-3.5 text-[14.5px] leading-[1.7] text-foreground placeholder:text-muted-foreground/65 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                      value={answers[currentQuestion.id] || ''}
                      onChange={(e) => handleAnswerChange(e.target.value)}
                      placeholder="Compose your structured written answer…"
                    />
                    <p className="text-right font-mono text-[11px] text-muted-foreground tabular-nums">
                      {wordCount} {wordCount === 1 ? 'word' : 'words'}
                    </p>
                  </div>
                )}
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-border bg-secondary/35 px-6 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
                <Button variant="outline" size="sm" onClick={handleNavigatePrev} disabled={currentIndex === 0}>
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>Previous</span>
                </Button>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-brass-700 hover:text-brass-700 dark:text-brass-300 dark:hover:text-brass-200"
                    onClick={handleMarkForReview}
                  >
                    <Flag className="h-3.5 w-3.5" />
                    <span>Mark for review</span>
                  </Button>
                  <Button variant="ghost" size="sm" onClick={handleClearResponse}>
                    Clear
                  </Button>
                  <Button variant="default" size="sm" onClick={handleSaveAndNext}>
                    <span>Save &amp; next</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </article>
          )}
        </div>

        <aside className="w-full shrink-0 overflow-y-auto border-t border-foreground/15 bg-card p-5 lg:w-[290px] lg:border-l lg:border-t-0">
          <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
            <h3 className="editorial-kicker text-foreground">Question sheet</h3>
            <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
              {summary.answered}/{summary.total}
            </span>
          </div>

          <div className="mb-5 grid grid-cols-6 gap-2 sm:grid-cols-8 lg:grid-cols-5">
            {exam.questions?.map((q, idx) => (
              <button
                key={q.id}
                type="button"
                className={`h-9 w-full rounded-sm font-mono text-[12px] font-medium tabular-nums transition-colors ${getPaletteColor(answerStates[q.id] || ANSWER_STATES.NOT_VISITED)} ${
                  idx === currentIndex ? 'ring-2 ring-brass ring-offset-2 ring-offset-card' : ''
                }`}
                onClick={() => handleQuestionClick(idx)}
              >
                {q.questionNumber}
              </button>
            ))}
          </div>

          <div className="space-y-2 border-t border-border pt-4 text-[12px] text-muted-foreground">
            <div className="flex items-center gap-2.5">
              <span className="h-3.5 w-3.5 shrink-0 rounded-sm border border-border bg-secondary/70" />
              <span>Not visited</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="h-3.5 w-3.5 shrink-0 rounded-sm border border-oxblood-500/40 bg-oxblood-500/10" />
              <span>Not answered</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="h-3.5 w-3.5 shrink-0 rounded-sm bg-pine-700 dark:bg-pine-500" />
              <span>Answered</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="h-3.5 w-3.5 shrink-0 rounded-sm border border-brass-500/45 bg-brass-500/15" />
              <span>Marked for review</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="h-3.5 w-3.5 shrink-0 rounded-sm bg-brass-500 dark:bg-brass-400" />
              <span>Answered &amp; marked</span>
            </div>
          </div>

          <div className="mt-5 space-y-2 border-t border-foreground/15 pt-4 text-[13px]">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Total questions</span>
              <span className="font-mono font-medium tabular-nums text-foreground">{summary.total}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Answered</span>
              <span className="font-mono font-medium tabular-nums text-pine-700 dark:text-pine-300">{summary.answered}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Unanswered</span>
              <span className="font-mono font-medium tabular-nums text-oxblood-600 dark:text-oxblood-300">{summary.notAnswered}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Marked for review</span>
              <span className="font-mono font-medium tabular-nums text-brass-700 dark:text-brass-300">{summary.markedForReview}</span>
            </div>
          </div>

          <div className="mt-5 border-t border-border pt-4 font-mono text-[10.5px] leading-relaxed text-muted-foreground">
            Paper auto-saves every 30 seconds. Total marks:{' '}
            <span className="text-foreground tabular-nums">{exam.totalMarks}</span>.
          </div>
        </aside>
      </div>

      <Dialog open={showSubmitDialog} onOpenChange={setShowSubmitDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Submit examination paper</DialogTitle>
            <DialogDescription>
              Are you sure you want to conclude this attempt? Unanswered questions will remain blank.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-3 divide-x divide-border rounded-sm border border-border bg-secondary/40 py-3 text-center">
            <div>
              <p className="font-display text-xl font-medium tabular-nums text-pine-700 dark:text-pine-300">{summary.answered}</p>
              <p className="editorial-kicker mt-0.5 text-muted-foreground">Done</p>
            </div>
            <div>
              <p className="font-display text-xl font-medium tabular-nums text-oxblood-600 dark:text-oxblood-300">{summary.notAnswered}</p>
              <p className="editorial-kicker mt-0.5 text-muted-foreground">Blank</p>
            </div>
            <div>
              <p className="font-display text-xl font-medium tabular-nums text-brass-700 dark:text-brass-300">{summary.markedForReview}</p>
              <p className="editorial-kicker mt-0.5 text-muted-foreground">Marked</p>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowSubmitDialog(false)}>Cancel</Button>
            <Button variant="default" onClick={handleConfirmSubmit} disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              <span>Confirm submit</span>
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showTimeUp} onOpenChange={setShowTimeUp}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Examination concluded</DialogTitle>
            <DialogDescription>
              Time has elapsed or the warning limit was reached. Your responses are being recorded now.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end">
            <Button variant="default" disabled>
              {isSubmitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              <span>{isSubmitting ? 'Submitting…' : 'Submitted'}</span>
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
