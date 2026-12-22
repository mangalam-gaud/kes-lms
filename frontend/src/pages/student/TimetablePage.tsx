import { useState, useEffect } from 'react';
import { Card, CardContent } from '../../components/ui/card';
import { Calendar, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { cn } from '@/lib/utils';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const HOURS = Array.from({ length: 12 }, (_, i) => `${String(i + 7).padStart(2, '0')}:00`);
const TOTAL_MINUTES = 12 * 60;

interface TimetableEntry {
  id: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  room?: string;
  status: string;
  subject: { id: string; name: string; code: string };
  teacher: { id: string; firstName: string; lastName: string };
}

export default function TimetablePage() {
  const [entries, setEntries] = useState<TimetableEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const today = new Date().getDay();

  useEffect(() => {
    fetch(`${API_BASE}/timetables/student`, { credentials: 'include' })
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error);
        setEntries(j.data || []);
      })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, []);

  const activeEntries = entries.filter((e) => e.status === 'ACTIVE');

  function entriesForDay(day: number) {
    return activeEntries
      .filter((e) => e.dayOfWeek === day)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }

  function timeToMinutes(time: string): number {
    const [h, m] = time.split(':').map(Number);
    return (h - 7) * 60 + m;
  }

  function getBlockStyle(entry: TimetableEntry): React.CSSProperties {
    const start = Math.max(0, timeToMinutes(entry.startTime));
    const end = Math.min(TOTAL_MINUTES, timeToMinutes(entry.endTime));
    const duration = Math.max(30, end - start);
    return {
      top: `${(start / TOTAL_MINUTES) * 100}%`,
      height: `${(duration / TOTAL_MINUTES) * 100}%`,
    };
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="space-y-1.5 border-b border-foreground/15 pb-5">
        <p className="editorial-kicker flex items-center gap-2 text-brass">
          <span className="inline-block h-px w-5 bg-brass" aria-hidden="true" />
          <span>Weekly schedule</span>
        </p>
        <h1 className="font-display text-[30px] font-medium leading-[1.08] tracking-[-0.025em] text-foreground sm:text-[34px]">
          My Timetable
        </h1>
        <p className="text-[13.5px] text-muted-foreground">
          Recurring lecture calendar · <span className="font-medium text-foreground">{DAYS[today]}</span> is marked in brass.
        </p>
      </div>

      <Card>
        <CardContent className="p-4 sm:p-5">
          {loading ? (
            <div className="flex flex-col items-center justify-center gap-3 py-16">
              <Loader2 className="h-6 w-6 animate-spin text-brass" />
              <p className="editorial-kicker text-muted-foreground">Loading weekly schedule</p>
            </div>
          ) : activeEntries.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Calendar className="h-7 w-7 text-muted-foreground/55" />
              <p className="mt-3 font-display text-[19px] font-medium text-foreground">No classes scheduled yet</p>
              <p className="mt-1 max-w-sm text-[13px] text-muted-foreground">
                Your weekly lectures will appear here as soon as your batch timetable is published.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto pb-1">
              <div className="grid min-w-[780px] grid-cols-7 divide-x divide-border overflow-hidden rounded-sm border border-border">
                {DAYS.map((day, idx) => {
                  const isToday = idx === today;
                  return (
                    <div
                      key={day}
                      className={cn(
                        'min-w-0',
                        isToday ? 'bg-primary-soft/25' : 'bg-card'
                      )}
                    >
                      <div
                        className={cn(
                          'border-b px-2 py-2.5 text-center font-mono text-[10.5px] font-medium uppercase tracking-[0.1em]',
                          isToday
                            ? 'border-brass bg-primary text-primary-foreground'
                            : 'border-border bg-secondary/55 text-muted-foreground'
                        )}
                      >
                        {day.slice(0, 3)}
                        {isToday ? ' · Today' : ''}
                      </div>
                      <div className="relative h-[648px]">
                        {HOURS.map((h) => (
                          <div
                            key={h}
                            className="h-[54px] border-t border-border/50 pr-1.5 pt-0.5 text-right font-mono text-[10px] text-muted-foreground/70 tabular-nums first:border-t-0"
                          >
                            {h}
                          </div>
                        ))}
                        {entriesForDay(idx).map((entry) => (
                          <div
                            key={entry.id}
                            className={cn(
                              'absolute inset-x-1 overflow-hidden rounded-sm border border-l-2 px-2 py-1 text-[11.5px] transition-colors',
                              isToday
                                ? 'border-primary/35 border-l-brass bg-card hover:bg-primary-soft/50'
                                : 'border-border border-l-primary bg-background hover:bg-secondary/75'
                            )}
                            style={getBlockStyle(entry)}
                            title={`${entry.subject.name} (${entry.startTime}–${entry.endTime})`}
                          >
                            <div className="truncate font-medium text-foreground">
                              {entry.subject.name}
                            </div>
                            <div className="truncate font-mono text-[10px] text-brass-700 dark:text-brass-300 tabular-nums">
                              {entry.startTime}–{entry.endTime}
                            </div>
                            <div className="truncate text-[10px] text-muted-foreground">
                              {entry.teacher.firstName} {entry.teacher.lastName}
                              {entry.room ? ` · ${entry.room}` : ''}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
