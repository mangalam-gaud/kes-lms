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
      case ANSWER_STATES.NOT_VISITED: return 'bg-secondary text-muted-foreground border border-border';
      case ANSWER_STATES.NOT_ANSWERED: return 'bg-oxblood-500/10 text-oxblood-600 dark:text-oxblood-300 border border-oxblood-500/35';
      case ANSWER_STATES.ANSWERED: return 'bg-pine-600 text-white border border-pine-600';
      case ANSWER_STATES.MARKED_FOR_REVIEW: return 'bg-harbour-500/10 text-harbour-600 dark:text-harbour-300 border border-harbour-500/35';
      case ANSWER_STATES.ANSWERED_AND_MARKED: return 'bg-harbour-500 text-white border border-harbour-500';
      default: return 'bg-secondary text-muted-foreground border border-border';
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
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!exam || !initialized) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-muted-foreground">Failed to load exam</p>
      </div>
    );
  }

  const currentQuestion = exam.questions?.[currentIndex];
  const isLowTime = remainingSeconds !== null && remainingSeconds < 300;

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-background">
      <header className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3 border-b border-border bg-card shrink-0 z-10">
        <div className="flex items-center gap-3 min-w-0">
          <h1 className="text-base sm:text-lg font-semibold truncate">{exam.title}</h1>
          {saveStatus === 'saving' && <span className="text-xs text-muted-foreground animate-pulse">Saving...</span>}
          {saveStatus === 'saved' && <span className="text-xs text-[#15803d] dark:text-[#4ade80]">Saved</span>}
        </div>
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          {!isFullscreen && (
            <span className="text-xs text-[#9f1239] dark:text-[#fda4af] flex items-center gap-1">
              <AlertTriangle className="h-3 w-3" /> Not fullscreen
            </span>
          )}
          {violationCount > 0 && (
            <span className="text-xs text-[#b45309] dark:text-[#fbbf24] flex items-center gap-1">
              <AlertTriangle className="h-3 w-3" /> Warnings: {violationCount}/3
            </span>
          )}
          <div className={`flex items-center gap-2 font-mono text-base sm:text-lg font-semibold ${isLowTime ? 'text-[#b0183a] dark:text-[#fb7185] animate-pulse' : 'text-foreground'}`}>
            <Clock className="h-4 w-4 sm:h-5 sm:w-5" />
            {remainingSeconds !== null ? formatTime(remainingSeconds) : '--:--:--'}
          </div>
          <Button variant="default" size="sm" onClick={() => setShowSubmitDialog(true)} disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}
            {isSubmitting ? 'Submitting...' : 'Submit'}
          </Button>
        </div>
      </header>

      <div className="flex flex-1 flex-col lg:flex-row lg:overflow-hidden">
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {currentQuestion && (
            <div className="max-w-3xl mx-auto space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-muted-foreground">
                    Question {currentQuestion.questionNumber} of {exam.questions?.length}
                  </span>
                  <Badge className="bg-secondary text-muted-foreground border border-border">{currentQuestion.questionType.replace(/_/g, ' ')}</Badge>
                  <Badge className="bg-primary-soft text-primary-soft-foreground border border-primary/30">{currentQuestion.marks} marks</Badge>
                </div>
              </div>

              <div className="text-base font-medium">{currentQuestion.questionText}</div>

              {currentQuestion.questionType === 'MCQ' && currentQuestion.options && (
                <div className="space-y-3">
                  {currentQuestion.options.map(opt => (
                    <label
                      key={opt.id}
                      className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                        answers[currentQuestion.id] === opt.text ? 'border-primary bg-primary/5' : 'border-input hover:bg-accent'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`q-${currentQuestion.id}`}
                        value={opt.text}
                        checked={answers[currentQuestion.id] === opt.text}
                        onChange={() => handleAnswerChange(opt.text)}
                        className="h-4 w-4"
                      />
                      <span className="text-sm">{opt.text}</span>
                    </label>
                  ))}
                </div>
              )}

              {currentQuestion.questionType === 'TRUE_FALSE' && (
                <div className="space-y-3">
                  {['True', 'False'].map(val => (
                    <label
                      key={val}
                      className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                        answers[currentQuestion.id] === val ? 'border-primary bg-primary/5' : 'border-input hover:bg-accent'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`q-${currentQuestion.id}`}
                        value={val}
                        checked={answers[currentQuestion.id] === val}
                        onChange={() => handleAnswerChange(val)}
                        className="h-4 w-4"
                      />
                      <span className="text-sm">{val}</span>
                    </label>
                  ))}
                </div>
              )}

              {currentQuestion.questionType === 'SHORT_ANSWER' && (
                <textarea
                  className="flex min-h-[120px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm"
                  value={answers[currentQuestion.id] || ''}
                  onChange={(e) => handleAnswerChange(e.target.value)}
                  placeholder="Type your answer..."
                />
              )}

              {currentQuestion.questionType === 'LONG_ANSWER' && (
                <textarea
                  className="flex min-h-[300px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm"
                  value={answers[currentQuestion.id] || ''}
                  onChange={(e) => handleAnswerChange(e.target.value)}
                  placeholder="Type your detailed answer..."
                />
              )}

              <div className="flex flex-col-reverse gap-3 pt-4 border-t sm:flex-row sm:items-center sm:justify-between">
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={handleNavigatePrev} disabled={currentIndex === 0}>
                    <ChevronLeft className="h-4 w-4 mr-1" /> Previous
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="ghost" size="sm" className="text-harbour-600 dark:text-harbour-300" onClick={handleMarkForReview}>
                    <Flag className="h-4 w-4 mr-1" /> Mark for Review
                  </Button>
                  <Button variant="ghost" size="sm" onClick={handleClearResponse}>
                    Clear
                  </Button>
                  <Button variant="default" size="sm" onClick={handleSaveAndNext}>
                    Save & Next <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="w-full lg:w-72 border-t lg:border-t-0 lg:border-l border-border bg-card p-4 overflow-y-auto shrink-0">
          <h3 className="text-sm font-semibold mb-3">Question Palette</h3>
          <div className="grid grid-cols-6 sm:grid-cols-8 lg:grid-cols-5 gap-2 mb-4">
            {exam.questions?.map((q, idx) => (
              <button
                key={q.id}
                className={`w-10 h-10 rounded-md text-xs font-medium transition-colors ${getPaletteColor(answerStates[q.id] || ANSWER_STATES.NOT_VISITED)} ${
                  idx === currentIndex ? 'ring-2 ring-primary ring-offset-2 ring-offset-card' : ''
                }`}
                onClick={() => handleQuestionClick(idx)}
              >
                {q.questionNumber}
              </button>
            ))}
          </div>

          <div className="space-y-2 text-xs text-muted-foreground">
            <div className="flex items-center gap-2"><span className="w-4 h-4 rounded bg-secondary border border-border" /> Not Visited</div>
            <div className="flex items-center gap-2"><span className="w-4 h-4 rounded bg-oxblood-500/10 border border-oxblood-500/35" /> Not Answered</div>
            <div className="flex items-center gap-2"><span className="w-4 h-4 rounded bg-pine-600" /> Answered</div>
            <div className="flex items-center gap-2"><span className="w-4 h-4 rounded bg-harbour-500/10 border border-harbour-500/35" /> Marked &amp; Review</div>
            <div className="flex items-center gap-2"><span className="w-4 h-4 rounded bg-harbour-500" /> Ans &amp; Marked</div>
          </div>

          <hr className="my-4 border-border" />

          <div className="space-y-1 text-sm">
            <div className="flex justify-between"><span>Total</span><span className="font-semibold tabular-nums">{summary.total}</span></div>
            <div className="flex justify-between"><span>Answered</span><span className="font-semibold tabular-nums text-pine-700 dark:text-pine-300">{summary.answered}</span></div>
            <div className="flex justify-between"><span>Not Answered</span><span className="font-semibold tabular-nums text-oxblood-600 dark:text-oxblood-300">{summary.notAnswered}</span></div>
            <div className="flex justify-between"><span>Marked for Review</span><span className="font-semibold tabular-nums text-harbour-600 dark:text-harbour-300">{summary.markedForReview}</span></div>
          </div>
        </div>
      </div>

      <Dialog open={showSubmitDialog} onOpenChange={setShowSubmitDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Submit Exam</DialogTitle><DialogDescription>Are you sure you want to submit? Unanswered questions will be marked as not answered.</DialogDescription></DialogHeader>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowSubmitDialog(false)}>Cancel</Button>
            <Button variant="default" onClick={handleConfirmSubmit}>
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}
              Submit
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showTimeUp} onOpenChange={setShowTimeUp}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Time's Up!</DialogTitle><DialogDescription>The exam time has ended. Your answers are being submitted.</DialogDescription></DialogHeader>
          <div className="flex justify-end">
            <Button variant="default" disabled>
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}
              {isSubmitting ? 'Submitting...' : 'Submitted'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
