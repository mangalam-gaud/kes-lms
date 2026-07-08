import { useState, useEffect } from 'react';
import { Card, CardContent } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const HOURS = Array.from({ length: 12 }, (_, i) => `${String(i + 7).padStart(2, '0')}:00`);

interface TimetableEntry {
  id: string; dayOfWeek: number; startTime: string; endTime: string; room?: string; status: string;
  batch: { id: string; name: string };
  subject: { id: string; name: string; code: string };
}

export default function TimetablePage() {
  const [entries, setEntries] = useState<TimetableEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_BASE}/timetables/teacher`, { credentials: 'include' })
      .then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.error); setEntries(j.data || []); })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, []);

  function entriesForDay(day: number) {
    return entries.filter((e) => e.dayOfWeek === day && e.status === 'ACTIVE')
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }

  function timeToPos(time: string): number {
    const [h, m] = time.split(':').map(Number);
    return (h - 7) * 60 + m;
  }

  function getOverlapStyle(entry: TimetableEntry): React.CSSProperties {
    const start = timeToPos(entry.startTime);
    const end = timeToPos(entry.endTime);
    return { top: `${(start / 12) * 100}%`, height: `${((end - start) / 12) * 100}%`, position: 'absolute', left: '2px', right: '2px', overflow: 'hidden' };
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">My Timetable</h1>
      <Card>
        <CardContent className="p-4">
          {loading ? (
            <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin" /></div>
          ) : (
            <div className="grid grid-cols-7 gap-1" style={{ minHeight: '600px' }}>
              {DAYS.map((day, idx) => (
                <div key={idx} className="border rounded-md">
                  <div className="text-center font-semibold text-sm py-2 bg-muted rounded-t-md sticky top-0">{day.slice(0, 3)}</div>
                  <div className="relative" style={{ height: '720px' }}>
                    {HOURS.map((h) => (
                      <div key={h} className="border-t text-xs text-muted-foreground text-right pr-1" style={{ height: '60px' }}>{h}</div>
                    ))}
                    {entriesForDay(idx).map((entry) => (
                      <div key={entry.id} className="absolute bg-primary/10 border border-primary/30 rounded-md px-1 py-0.5 text-xs overflow-hidden"
                        style={getOverlapStyle(entry)}
                        title={`${entry.subject.name}\n${entry.batch.name}${entry.room ? `\nRoom: ${entry.room}` : ''}`}>
                        <div className="font-medium truncate">{entry.subject.name}</div>
                        <div className="truncate text-[10px] text-muted-foreground">{entry.batch.name}</div>
                        <div className="truncate text-[10px] text-muted-foreground">{entry.room ? entry.room : ''}</div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
      {entries.filter((e) => e.status !== 'ACTIVE').length > 0 && (
        <Card>
          <CardContent className="p-4">
            <h3 className="text-sm font-semibold mb-2">Rescheduled / Cancelled</h3>
            <div className="space-y-1">
              {entries.filter((e) => e.status !== 'ACTIVE').map((e) => (
                <div key={e.id} className="flex items-center gap-3 text-sm p-2 border rounded-md">
                  <Badge variant={e.status === 'CANCELLED' ? 'destructive' : 'warning'}>{e.status}</Badge>
                  <span className="font-medium">{e.subject.code}</span>
                  <span className="text-muted-foreground">{e.batch.name}</span>
                  <span className="text-muted-foreground">{DAYS[e.dayOfWeek]} {e.startTime}-{e.endTime}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
