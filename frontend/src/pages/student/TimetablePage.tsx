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
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-2xl font-medium tracking-tight text-foreground">
          My Timetable
        </h1>
        <p className="text-sm text-muted-foreground">
          Weekly class schedule · {DAYS[today]} is highlighted
        </p>
      </div>

      <Card>
        <CardContent className="p-4">
          {loading ? (
            <div className="flex justify-center py-16">
              <Loader2 className="h-7 w-7 animate-spin text-muted-foreground" />
            </div>
          ) : activeEntries.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Calendar className="h-8 w-8 text-muted-foreground/70" />
              <p className="mt-3 text-sm font-medium text-foreground">No classes scheduled yet</p>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                Your weekly lectures will appear here as soon as your batch timetable is published.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto pb-2">
              <div className="grid min-w-[780px] grid-cols-7 gap-2">
                {DAYS.map((day, idx) => {
                  const isToday = idx === today;
                  return (
                    <div
                      key={day}
                      className={cn(
                        'overflow-hidden rounded-xl border',
                        isToday ? 'border-primary/60 bg-primary/[0.04]' : 'border-border bg-card'
                      )}
                    >
                      <div
                        className={cn(
                          'border-b px-2 py-2.5 text-center text-xs font-medium',
                          isToday
                            ? 'border-primary/40 bg-primary/15 text-primary-soft-foreground'
                            : 'border-border bg-secondary/50 text-muted-foreground'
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
                            className="absolute inset-x-1 overflow-hidden rounded-lg border border-primary/40 bg-primary/15 px-2 py-1 text-xs backdrop-blur-sm transition-colors hover:bg-primary/25"
                            style={getBlockStyle(entry)}
                            title={`${entry.subject.name} (${entry.startTime}–${entry.endTime})`}
                          >
                            <div className="truncate font-medium text-foreground">
                              {entry.subject.name}
                            </div>
                            <div className="truncate text-[10px] text-muted-foreground tabular-nums">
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
