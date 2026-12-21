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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold">Lecture Calendar</h1>
        <div className="flex items-center gap-2">
          <div className="flex rounded-md border">
            {(['month', 'week', 'day'] as const).map((v) => (
              <button key={v} className={`px-3 py-1.5 text-sm ${view === v ? 'bg-primary text-primary-foreground' : ''}`}
                onClick={() => setView(v)}>{v.charAt(0).toUpperCase() + v.slice(1)}</button>
            ))}
          </div>
        </div>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="mb-4 flex items-center justify-between gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate(-1)}><ChevronLeft className="h-4 w-4" /></Button>
            <h2 className="truncate text-center text-base font-semibold sm:text-lg">
              {view === 'month' && `${MONTHS[currentDate.getMonth()]} ${currentDate.getFullYear()}`}
              {view === 'week' && `Week of ${currentDate.toLocaleDateString()}`}
              {view === 'day' && currentDate.toLocaleDateString()}
            </h2>
            <Button variant="outline" size="sm" onClick={() => navigate(1)}><ChevronRight className="h-4 w-4" /></Button>
          </div>

          {loading ? (
            <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin" /></div>
          ) : view === 'month' ? (
            <div className="overflow-x-auto pb-1">
              <div className="min-w-[640px]">
                <div className="grid grid-cols-7 mb-1">
                  {DAYS.map((d) => (<div key={d} className="text-center text-xs font-medium py-2 sm:text-sm">{d}</div>))}
                </div>
                <div className="grid grid-cols-7 gap-px bg-border">
                  {getMonthGrid().map((date, i) => {
                    const isToday = date && date.toISOString().split('T')[0] === todayStr;
                    const dayLectures = date ? lecturesForDate(date) : [];
                    return (
                      <div key={i} className={`min-h-[84px] sm:min-h-[100px] bg-card p-1 ${isToday ? 'ring-2 ring-primary ring-inset' : ''} ${!date ? 'bg-muted/50' : ''}`}>
                        {date && (
                          <>
                            <p className={`text-xs font-medium mb-1 ${isToday ? 'text-primary' : 'text-muted-foreground'}`}>{date.getDate()}</p>
                            <div className="space-y-0.5">
                              {dayLectures.slice(0, 3).map((l) => (
                                <div key={l.id} className="text-[10px] px-1 py-0.5 rounded truncate bg-primary/10 border border-primary/20"
                                  title={`${l.title}\n${l.subject.name}\n${l.teacher.firstName} ${l.teacher.lastName}\n${l.batch.name}`}>
                                  {l.subject.code} - {l.batch.name}
                                </div>
                              ))}
                              {dayLectures.length > 3 && <p className="text-[10px] text-muted-foreground">+{dayLectures.length - 3} more</p>}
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
            <div className="space-y-2">
              {lectures.length === 0 ? <p className="text-center py-8 text-muted-foreground">No lectures for this period</p> : (
                lectures.map((l) => (
                  <div key={l.id} className="flex flex-col gap-2 rounded-md border p-3 sm:flex-row sm:items-center sm:gap-3">
                    <Badge variant={statusVariant[l.status] || 'default'} className="w-fit shrink-0 justify-center sm:w-24">{l.status}</Badge>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-sm">{l.title}</p>
                      <p className="text-xs text-muted-foreground">{l.subject.name} · {l.batch.name} · {l.teacher.firstName} {l.teacher.lastName}</p>
                    </div>
                    <div className="text-xs text-muted-foreground sm:shrink-0 sm:text-right">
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
