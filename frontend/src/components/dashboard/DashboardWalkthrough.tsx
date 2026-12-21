import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export type WalkthroughRole = 'ADMIN' | 'TEACHER' | 'STUDENT';

interface TourStep {
  title: string;
  description: string;
  actionLabel: string;
  href: string;
}

const TOUR_STEPS: Record<WalkthroughRole, ReadonlyArray<TourStep>> = {
  ADMIN: [
    {
      title: 'Set up academic structure',
      description: 'Review departments, courses, batches, and subjects assigned for the current term.',
      actionLabel: 'Open Academic',
      href: '/admin/academic',
    },
    {
      title: 'Keep timetables aligned',
      description: 'Publish weekly class schedules and update rooms or reschedules across batches.',
      actionLabel: 'Open Timetable',
      href: '/admin/timetable',
    },
    {
      title: 'Monitor high-level readiness',
      description: 'Check portal availability, campus notices, and account access from a clean overview.',
      actionLabel: 'Open Status',
      href: '/admin/monitoring',
    },
  ],
  TEACHER: [
    {
      title: 'Check your weekly classes',
      description: 'View all assigned lectures, rooms, and batches in your updated timetable.',
      actionLabel: 'Open Timetable',
      href: '/teacher/timetable',
    },
    {
      title: 'Mark daily attendance',
      description: 'Record batch attendance in seconds and review students who may need a follow-up.',
      actionLabel: 'Open Attendance',
      href: '/teacher/attendance',
    },
    {
      title: 'Manage coursework & exams',
      description: 'Publish assignments, evaluate submissions, and schedule assessments in one place.',
      actionLabel: 'Open Assignments',
      href: '/teacher/assignments',
    },
  ],
  STUDENT: [
    {
      title: 'Check your timetable',
      description: 'See every scheduled class, faculty member, and room for the week ahead.',
      actionLabel: 'Open Timetable',
      href: '/student/timetable',
    },
    {
      title: 'Stay ahead of submissions',
      description: 'Track upcoming assignments, upload coursework, and view graded feedback.',
      actionLabel: 'Open Assignments',
      href: '/student/assignments',
    },
    {
      title: 'Prepare for examinations',
      description: 'Review active exams, launch timed attempts, and check published results.',
      actionLabel: 'Open Exams',
      href: '/student/exams',
    },
  ],
};

const STORAGE_PREFIX = 'kes_lms_tour_dismissed_';

export default function DashboardWalkthrough({ role }: { role: WalkthroughRole }) {
  const navigate = useNavigate();
  const [visible, setVisible] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    try {
      const dismissed = window.localStorage.getItem(`${STORAGE_PREFIX}${role}`);
      setVisible(dismissed !== '1');
    } catch {
      setVisible(false);
    }

    const onOpen = (event: Event) => {
      const custom = event as CustomEvent<{ role?: WalkthroughRole }>;
      if (!custom.detail?.role || custom.detail.role === role) {
        setActiveIndex(0);
        setVisible(true);
      }
    };

    window.addEventListener('kes:open-tour', onOpen);
    return () => window.removeEventListener('kes:open-tour', onOpen);
  }, [role]);

  if (!visible) return null;

  const steps = TOUR_STEPS[role];
  const current = steps[activeIndex] ?? steps[0];

  const handleDismiss = () => {
    setVisible(false);
    try {
      window.localStorage.setItem(`${STORAGE_PREFIX}${role}`, '1');
    } catch {
      // ignore storage errors
    }
  };

  return (
    <section
      aria-label="Workspace quick walkthrough"
      className="animate-fade-up mb-6 rounded-2xl border border-border bg-card p-5 sm:p-6"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground">
            Quick walkthrough · Step {activeIndex + 1} of {steps.length}
          </p>
          <h2 className="font-display text-lg font-medium text-foreground">
            {current.title}
          </h2>
          <p className="max-w-2xl text-sm text-muted-foreground">
            {current.description}
          </p>
        </div>

        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss walkthrough"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-5 flex flex-col gap-4 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {steps.map((step, idx) => {
            const done = idx < activeIndex;
            const active = idx === activeIndex;
            return (
              <button
                key={step.title}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors',
                  active
                    ? 'bg-primary text-primary-foreground'
                    : done
                      ? 'bg-secondary text-foreground'
                      : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                )}
              >
                {done && <Check className="h-3 w-3" />}
                <span>0{idx + 1}. {step.actionLabel.replace('Open ', '')}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => navigate(current.href)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-medium text-primary-foreground transition-colors hover:opacity-90 whitespace-nowrap"
          >
            <span>{current.actionLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>

          {activeIndex < steps.length - 1 ? (
            <button
              type="button"
              onClick={() => setActiveIndex((prev) => prev + 1)}
              className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground whitespace-nowrap"
            >
              Next
            </button>
          ) : (
            <button
              type="button"
              onClick={handleDismiss}
              className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground whitespace-nowrap"
            >
              Finish guide
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
