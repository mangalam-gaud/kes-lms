import { useState, useEffect } from 'react';
import { Card, CardContent } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Calendar, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { cn } from '@/lib/utils';
import { DashboardHero } from '@/components/dashboard/DashboardPrimitives';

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
  batch: { id: string; name: string };
  subject: { id: string; name: string; code: string };
}

export default function TimetablePage() {
  const [entries, setEntries] = useState<TimetableEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const today = new Date().getDay();

  useEffect(() => {
    fetch(`${API_BASE}/timetables/teacher`, { credentials: 'include' })
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error);
        setEntries(j.data || []);
      })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, []);

  const activeEntries = entries.filter((e) => e.status === 'ACTIVE');
  const inactiveEntries = entries.filter((e) => e.status !== 'ACTIVE');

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
      <DashboardHero
        eyebrow="Weekly ledger"
        title="My Timetable"
        description={`Assigned lectures across the week · ${DAYS[today]} is highlighted.`}
      />

      <Card>
        <CardContent className="p-4 sm:p-5">
          {loading ? (
            <div className="flex justify-center py-16">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : activeEntries.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-sm border border-dashed border-border bg-secondary/35 py-16 text-center">
              <Calendar className="h-7 w-7 text-brass/80" />
              <p className="mt-3 font-display text-[17px] font-medium text-foreground">No lectures assigned yet</p>
              <p className="mt-1 max-w-sm text-[13px] text-muted-foreground">
                Your weekly teaching schedule will appear here once assigned by your coordinator.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto pb-1">
              <div className="grid min-w-[780px] grid-cols-7 divide-x divide-border border border-border">
                {DAYS.map((day, idx) => {
                  const isToday = idx === today;
                  return (
                    <div
                      key={day}
                      className={cn(
                        'min-w-0',
                        isToday ? 'border-t-2 border-t-brass bg-primary-soft/25' : 'bg-card'
                      )}
                    >
                      <div
                        className={cn(
                          'border-b px-2 py-2.5 text-center font-mono text-[10.5px] font-medium uppercase tracking-[0.1em]',
                          isToday
                            ? 'border-brass/40 bg-primary-soft/60 text-primary-soft-foreground'
                            : 'border-border bg-secondary/60 text-muted-foreground'
                        )}
                      >
                        {day.slice(0, 3)}
                        {isToday ? ' · Today' : ''}
                      </div>
                      <div className="relative h-[648px]">
                        {HOURS.map((h) => (
                          <div
                            key={h}
                            className="h-[54px] border-t border-border/55 pr-1.5 pt-0.5 text-right font-mono text-[10px] text-muted-foreground/75 tabular-nums first:border-t-0"
                          >
                            {h}
                          </div>
                        ))}
                        {entriesForDay(idx).map((entry) => (
                          <div
                            key={entry.id}
                            className="absolute inset-x-1 overflow-hidden rounded-sm border border-primary/30 border-l-2 border-l-brass bg-primary-soft/85 px-2 py-1 text-xs transition-colors hover:bg-primary-soft"
                            style={getBlockStyle(entry)}
                            title={`${entry.subject.name} · ${entry.batch.name}${entry.room ? ` · Room ${entry.room}` : ''}`}
                          >
                            <div className="truncate font-medium text-foreground">
                              {entry.subject.name}
                            </div>
                            <div className="truncate font-mono text-[10px] text-muted-foreground tabular-nums">
                              {entry.startTime}–{entry.endTime}
                            </div>
                            <div className="truncate text-[10px] text-muted-foreground">
                              {entry.batch.name}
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

      {inactiveEntries.length > 0 && (
        <Card>
          <CardContent className="p-5">
            <p className="editorial-kicker mb-3 text-brass">Exceptions</p>
            <h3 className="mb-3 font-display text-[18px] font-medium text-foreground">Rescheduled / Cancelled</h3>
            <div className="divide-y divide-border">
              {inactiveEntries.map((e) => (
                <div key={e.id} className="flex flex-wrap items-center gap-3 py-2.5 text-[13px]">
                  <Badge variant={e.status === 'CANCELLED' ? 'destructive' : 'warning'}>
                    {e.status}
                  </Badge>
                  <span className="font-mono font-medium text-foreground">{e.subject.code}</span>
                  <span className="text-muted-foreground">{e.batch.name}</span>
                  <span className="font-mono text-[12px] text-muted-foreground tabular-nums">
                    {DAYS[e.dayOfWeek]} · {e.startTime}–{e.endTime}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
