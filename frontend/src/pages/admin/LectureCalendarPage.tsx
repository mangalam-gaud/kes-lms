import { useState, useEffect } from 'react';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Card, CardContent } from '../../components/ui/card';
import { Loader2, ChevronLeft, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

interface Lecture {
  id: string; title: string; scheduledAt: string; startTime?: string; endTime?: string;
  status: string; lectureType: string;
  subject: { name: string; code: string };
  teacher: { firstName: string; lastName: string };
  batch: { name: string };
}

const statusVariant: Record<string, 'success' | 'secondary' | 'destructive' | 'default' | 'warning' | 'outline'> = {
  SCHEDULED: 'secondary', LIVE: 'success', COMPLETED: 'default', CANCELLED: 'destructive', RESCHEDULED: 'warning',
};

export default function LectureCalendarPage() {
  const [lectures, setLectures] = useState<Lecture[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'month' | 'week' | 'day'>('month');
  const [currentDate, setCurrentDate] = useState(new Date());

  function fetchCalendar() {
    setLoading(true);
    const params = new URLSearchParams({ view, date: currentDate.toISOString() });
    fetch(`${API_BASE}/lectures/calendar?${params.toString()}`, { credentials: 'include' })
      .then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.error); setLectures(j.data || []); })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => { fetchCalendar(); }, [view, currentDate]);

  function navigate(delta: number) {
    const d = new Date(currentDate);
    if (view === 'month') d.setMonth(d.getMonth() + delta);
    else if (view === 'week') d.setDate(d.getDate() + delta * 7);
    else d.setDate(d.getDate() + delta);
    setCurrentDate(d);
  }

  function getMonthGrid() {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startOffset = firstDay.getDay();
    const days: (Date | null)[] = [];
    for (let i = 0; i < startOffset; i++) days.push(null);
    for (let i = 1; i <= lastDay.getDate(); i++) days.push(new Date(year, month, i));
    while (days.length % 7 !== 0) days.push(null);
    return days;
  }

  function lecturesForDate(date: Date) {
    const dateStr = date.toISOString().split('T')[0];
    return lectures.filter((l) => l.scheduledAt.startsWith(dateStr));
  }

  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-foreground/15 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="editorial-kicker text-brass flex items-center gap-2">
            <span className="inline-block h-px w-5 bg-brass" aria-hidden="true" />
            <span>Academic schedule · Calendar</span>
          </p>
          <h1 className="font-display text-[30px] font-medium leading-[1.1] tracking-[-0.025em] text-foreground sm:text-[34px]">
            Lecture calendar
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex divide-x divide-border rounded-sm border border-border bg-card">
            {(['month', 'week', 'day'] as const).map((v) => (
              <button
                key={v}
                className={`px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.08em] transition-colors ${view === v ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'}`}
                onClick={() => setView(v)}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
      </div>

      <Card>
        <CardContent className="p-4 sm:p-5">
          <div className="mb-4 flex items-center justify-between gap-2 border-b border-border pb-3">
            <Button variant="outline" size="sm" onClick={() => navigate(-1)}><ChevronLeft className="h-4 w-4" /></Button>
            <h2 className="truncate text-center font-display text-[20px] font-medium tracking-[-0.015em] sm:text-[22px]">
              {view === 'month' && `${MONTHS[currentDate.getMonth()]} ${currentDate.getFullYear()}`}
              {view === 'week' && `Week of ${currentDate.toLocaleDateString()}`}
              {view === 'day' && currentDate.toLocaleDateString()}
            </h2>
            <Button variant="outline" size="sm" onClick={() => navigate(1)}><ChevronRight className="h-4 w-4" /></Button>
          </div>

          {loading ? (
            <div className="flex justify-center py-12"><Loader2 className="h-7 w-7 animate-spin text-muted-foreground" /></div>
          ) : view === 'month' ? (
            <div className="overflow-x-auto pb-1">
              <div className="min-w-[640px]">
                <div className="grid grid-cols-7 mb-1 border-b border-border">
                  {DAYS.map((d) => (<div key={d} className="editorial-kicker py-2 text-center text-muted-foreground">{d}</div>))}
                </div>
                <div className="grid grid-cols-7 gap-px border border-border bg-border">
                  {getMonthGrid().map((date, i) => {
                    const isToday = date && date.toISOString().split('T')[0] === todayStr;
                    const dayLectures = date ? lecturesForDate(date) : [];
                    return (
                      <div key={i} className={`min-h-[84px] sm:min-h-[100px] bg-card p-1.5 ${isToday ? 'border-t-2 border-t-brass bg-primary-soft/45' : ''} ${!date ? 'bg-secondary/50' : ''}`}>
                        {date && (
                          <>
                            <p className={`mb-1 font-mono text-[11px] tabular-nums ${isToday ? 'font-medium text-primary' : 'text-muted-foreground'}`}>{date.getDate()}</p>
                            <div className="space-y-1">
                              {dayLectures.slice(0, 3).map((l) => (
                                <div key={l.id} className="truncate rounded-sm border border-primary/20 bg-primary-soft px-1.5 py-0.5 font-mono text-[10px] text-primary-soft-foreground"
                                  title={`${l.title}\n${l.subject.name}\n${l.teacher.firstName} ${l.teacher.lastName}\n${l.batch.name}`}>
                                  {l.subject.code} - {l.batch.name}
                                </div>
                              ))}
                              {dayLectures.length > 3 && <p className="font-mono text-[10px] text-muted-foreground">+{dayLectures.length - 3} more</p>}
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-border rounded-sm border border-border">
              {lectures.length === 0 ? <p className="py-10 text-center font-mono text-[12px] text-muted-foreground">No lectures for this period</p> : (
                lectures.map((l) => (
                  <div key={l.id} className="flex flex-col gap-2 p-3.5 sm:flex-row sm:items-center sm:gap-3">
                    <Badge variant={statusVariant[l.status] || 'default'} className="w-fit shrink-0 justify-center sm:w-24">{l.status}</Badge>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13.5px] font-medium text-foreground">{l.title}</p>
                      <p className="text-[12px] text-muted-foreground">{l.subject.name} · {l.batch.name} · {l.teacher.firstName} {l.teacher.lastName}</p>
                    </div>
                    <div className="font-mono text-[11px] tabular-nums text-muted-foreground sm:shrink-0 sm:text-right">
                      <p>{new Date(l.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                      {l.startTime && l.endTime && <p>{l.startTime}-{l.endTime}</p>}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
