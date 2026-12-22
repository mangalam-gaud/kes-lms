import { useState, useEffect } from 'react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Badge } from '../../components/ui/badge';
import {
  Card, CardContent,
} from '../../components/ui/card';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '../../components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '../../components/ui/select';
import { Loader2, Plus, Pencil, Trash2, XCircle, RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

async function fetchApi(path: string, options?: RequestInit) {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include', headers: { 'Content-Type': 'application/json', ...options?.headers }, ...options,
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Request failed');
  return json.data;
}

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const HOURS = Array.from({ length: 12 }, (_, i) => `${String(i + 7).padStart(2, '0')}:00`);

interface Batch { id: string; name: string }
interface Subject { id: string; name: string; code: string }
interface Teacher { id: string; firstName: string; lastName: string; teacherId: string }
interface TimetableEntry {
  id: string; dayOfWeek: number; startTime: string; endTime: string; room?: string;
  status: string; cancelReason?: string; effectiveFrom?: string; effectiveTo?: string;
  batch: Batch; subject: Subject; teacher: Teacher;
  rescheduledTo?: { id: string };
}

const statusBadgeVariant: Record<string, 'success' | 'secondary' | 'destructive' | 'default' | 'warning'> = {
  ACTIVE: 'success', CANCELLED: 'destructive', RESCHEDULED: 'warning',
};

export default function TimetablePage() {
  const [entries, setEntries] = useState<TimetableEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const [batches, setBatches] = useState<Batch[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [filterBatchId, setFilterBatchId] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const [showReschedule, setShowReschedule] = useState(false);
  const [rescheduleEntry, setRescheduleEntry] = useState<TimetableEntry | null>(null);
  const [rescheduleForm, setRescheduleForm] = useState<Record<string, string>>({});

  const [showCancel, setShowCancel] = useState(false);
  const [cancelEntry, setCancelEntry] = useState<TimetableEntry | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  function fetchTimetable() {
    const params = new URLSearchParams();
    if (filterBatchId) params.set('batchId', filterBatchId);
    setLoading(true);
    fetch(`${API_BASE}/timetables?${params.toString()}`, { credentials: 'include' })
      .then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.error); setEntries(j.data || []); })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => { fetchTimetable(); }, [filterBatchId]);

  useEffect(() => {
    fetchApi('/batches?limit=100').then(setBatches).catch(() => {});
    fetchApi('/subjects?limit=1000').then(setSubjects).catch(() => {});
    fetchApi('/teachers?limit=1000').then(setTeachers).catch(() => {});
  }, []);

  function openCreate() {
    setEditId(null);
    setForm({ batchId: '', subjectId: '', teacherId: '', dayOfWeek: '1', startTime: '09:00', endTime: '10:00', room: '', effectiveFrom: '', effectiveTo: '' });
    setShowForm(true);
  }

  function openEdit(entry: TimetableEntry) {
    setEditId(entry.id);
    setForm({
      batchId: entry.batch.id, subjectId: entry.subject.id, teacherId: entry.teacher.id,
      dayOfWeek: String(entry.dayOfWeek), startTime: entry.startTime, endTime: entry.endTime,
      room: entry.room || '', effectiveFrom: entry.effectiveFrom ? entry.effectiveFrom.split('T')[0] : '',
      effectiveTo: entry.effectiveTo ? entry.effectiveTo.split('T')[0] : '',
    });
    setShowForm(true);
  }

  async function save() {
    setSaving(true);
    try {
      const body: Record<string, any> = { ...form };
      if (!body.room) delete body.room;
      if (!body.effectiveFrom) delete body.effectiveFrom;
      if (!body.effectiveTo) delete body.effectiveTo;
      if (editId) {
        await fetchApi(`/timetables/${editId}`, { method: 'PUT', body: JSON.stringify(body) });
        toast.success('Entry updated');
      } else {
        await fetchApi('/timetables', { method: 'POST', body: JSON.stringify(body) });
        toast.success('Entry created');
      }
      setShowForm(false);
      fetchTimetable();
    } catch (err: any) { toast.error(err.message); }
    finally { setSaving(false); }
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this timetable entry?')) return;
    try { await fetchApi(`/timetables/${id}`, { method: 'DELETE' }); toast.success('Entry deleted'); fetchTimetable(); }
    catch (err: any) { toast.error(err.message); }
  }

  function openReschedule(e: TimetableEntry) {
    setRescheduleEntry(e);
    setRescheduleForm({ dayOfWeek: String(e.dayOfWeek), startTime: e.startTime, endTime: e.endTime, reason: '' });
    setShowReschedule(true);
  }

  async function saveReschedule() {
    if (!rescheduleEntry) return;
    setSaving(true);
    try {
      const body: Record<string, any> = { ...rescheduleForm };
      if (!body.reason) delete body.reason;
      await fetchApi(`/timetables/${rescheduleEntry.id}/reschedule`, { method: 'POST', body: JSON.stringify(body) });
      toast.success('Entry rescheduled');
      setShowReschedule(false);
      fetchTimetable();
    } catch (err: any) { toast.error(err.message); }
    finally { setSaving(false); }
  }

  function openCancel(e: TimetableEntry) { setCancelEntry(e); setCancelReason(''); setShowCancel(true); }

  async function saveCancel() {
    if (!cancelEntry) return;
    try {
      const body: Record<string, any> = {};
      if (cancelReason) body.reason = cancelReason;
      await fetchApi(`/timetables/${cancelEntry.id}/cancel`, { method: 'POST', body: JSON.stringify(body) });
      toast.success('Entry cancelled');
      setShowCancel(false);
      fetchTimetable();
    } catch (err: any) { toast.error(err.message); }
  }

  function entriesForDay(day: number): TimetableEntry[] {
    return entries.filter((e) => e.dayOfWeek === day && e.status === 'ACTIVE')
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }

  function timeToPos(time: string): number {
    const [h, m] = time.split(':').map(Number);
    return (h - 7) * 60 + m;
  }

  function getOverlapStyle(entry: TimetableEntry): React.CSSProperties {
    const start = Math.max(0, timeToPos(entry.startTime));
    const end = Math.min(720, timeToPos(entry.endTime));
    const duration = Math.max(30, end - start);
    return {
      top: `${(start / 720) * 100}%`,
      height: `${(duration / 720) * 100}%`,
      position: 'absolute' as const,
      left: '4px', right: '4px',
      overflow: 'hidden',
    };
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-foreground/15 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="editorial-kicker text-brass flex items-center gap-2">
            <span className="inline-block h-px w-5 bg-brass" aria-hidden="true" />
            <span>Academic schedule · Weekly grid</span>
          </p>
          <h1 className="font-display text-[30px] font-medium leading-[1.1] tracking-[-0.025em] text-foreground sm:text-[34px]">
            Timetable management
          </h1>
          <p className="text-[13.5px] text-muted-foreground">Schedule, edit, and reschedule weekly batch sessions.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="w-full sm:w-56">
            <Select value={filterBatchId || 'ALL'} onValueChange={(v) => setFilterBatchId(v === 'ALL' ? '' : v)}>
              <SelectTrigger><SelectValue placeholder="All Batches" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Batches</SelectItem>
                {batches.map((b) => (<SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>))}
              </SelectContent>
            </Select>
          </div>
          <Button onClick={openCreate}><Plus className="h-4 w-4" /> Add Entry</Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-4">
          {loading ? (
            <div className="flex justify-center py-12"><Loader2 className="h-7 w-7 animate-spin text-muted-foreground" /></div>
          ) : (
            <div className="overflow-x-auto pb-2">
            <div className="grid min-w-[800px] grid-cols-7 gap-2">
              {DAYS.map((day, idx) => (
                <div key={idx} className="overflow-hidden rounded-sm border border-border bg-card">
                  <div className="editorial-kicker sticky top-0 border-b border-border bg-secondary py-2.5 text-center text-muted-foreground">{day.slice(0, 3)}</div>
                  <div className="relative" style={{ height: '648px' }}>
                    {HOURS.map((h) => (
                      <div key={h} className="border-t border-border/60 pr-1.5 pt-0.5 text-right font-mono text-[10px] text-muted-foreground/75 tabular-nums first:border-t-0" style={{ height: '54px' }}>{h}</div>
                    ))}
                    {entriesForDay(idx).map((entry) => (
                      <div
                        key={entry.id}
                        className="group absolute cursor-pointer overflow-hidden rounded-sm border border-primary/25 border-l-2 border-l-brass bg-primary-soft px-2 py-1 text-xs transition-colors hover:bg-primary-soft/80"
                        style={getOverlapStyle(entry)}
                        title={`${entry.subject.name}\n${entry.teacher.firstName} ${entry.teacher.lastName}\n${entry.batch.name}${entry.room ? `\nRoom: ${entry.room}` : ''}`}
                      >
                        <div className="truncate font-mono text-[11px] font-medium text-primary-soft-foreground">{entry.subject.code}</div>
                        <div className="truncate text-[10px] text-muted-foreground">{entry.teacher.firstName} {entry.teacher.lastName}</div>
                        <div className="truncate text-[10px] text-muted-foreground">{entry.batch.name}{entry.room ? ` · ${entry.room}` : ''}</div>
                        <div className="absolute right-0 top-0 hidden gap-0.5 border-b border-l border-border bg-card p-0.5 group-hover:flex">
                          <button onClick={(e) => { e.stopPropagation(); openEdit(entry); }} className="p-0.5 hover:text-primary"><Pencil className="h-3 w-3" /></button>
                          <button onClick={(e) => { e.stopPropagation(); openReschedule(entry); }} className="p-0.5 hover:text-brass-600 dark:hover:text-brass-300"><RotateCcw className="h-3 w-3" /></button>
                          <button onClick={(e) => { e.stopPropagation(); openCancel(entry); }} className="p-0.5 hover:text-oxblood-600 dark:hover:text-oxblood-300"><XCircle className="h-3 w-3" /></button>
                          <button onClick={(e) => { e.stopPropagation(); handleDelete(entry.id); }} className="p-0.5 hover:text-destructive"><Trash2 className="h-3 w-3" /></button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5">
          <h3 className="editorial-kicker mb-3 text-muted-foreground">Non-active entries</h3>
          {entries.filter((e) => e.status !== 'ACTIVE').length === 0 ? (
            <p className="font-mono text-[12px] text-muted-foreground">No non-active entries.</p>
          ) : (
            <div className="divide-y divide-border rounded-sm border border-border">
              {entries.filter((e) => e.status !== 'ACTIVE').map((e) => (
                <div key={e.id} className="flex flex-wrap items-center gap-2 px-3 py-2.5 text-sm sm:gap-3">
                  <Badge variant={statusBadgeVariant[e.status] || 'default'}>{e.status}</Badge>
                  <span className="font-mono text-[12px] font-medium">{e.subject.code}</span>
                  <span className="text-muted-foreground">{e.batch.name}</span>
                  <span className="font-mono text-[11.5px] tabular-nums text-muted-foreground">{DAYS[e.dayOfWeek]} {e.startTime}-{e.endTime}</span>
                  {e.cancelReason && <span className="text-destructive">({e.cancelReason})</span>}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editId ? 'Edit Timetable Entry' : 'Create Timetable Entry'}</DialogTitle></DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Batch *</Label>
                <Select value={form.batchId} onValueChange={(v) => setForm({ ...form, batchId: v })}>
                  <SelectTrigger><SelectValue placeholder="Select batch" /></SelectTrigger>
                  <SelectContent>
                    {batches.map((b) => (<SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Subject *</Label>
                <Select value={form.subjectId} onValueChange={(v) => setForm({ ...form, subjectId: v })}>
                  <SelectTrigger><SelectValue placeholder="Select subject" /></SelectTrigger>
                  <SelectContent>
                    {subjects.map((s) => (<SelectItem key={s.id} value={s.id}>{s.name} ({s.code})</SelectItem>))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Teacher *</Label>
              <Select value={form.teacherId} onValueChange={(v) => setForm({ ...form, teacherId: v })}>
                <SelectTrigger><SelectValue placeholder="Select teacher" /></SelectTrigger>
                <SelectContent>
                  {teachers.map((t) => (<SelectItem key={t.id} value={t.id}>{t.firstName} {t.lastName} ({t.teacherId})</SelectItem>))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label>Day *</Label>
                <Select value={form.dayOfWeek} onValueChange={(v) => setForm({ ...form, dayOfWeek: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {DAYS.map((d, i) => (<SelectItem key={i} value={String(i)}>{d}</SelectItem>))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Start *</Label>
                <Input type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>End *</Label>
                <Input type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Room</Label>
              <Input value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })} placeholder="e.g. Room 101" />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Effective From</Label>
                <Input type="date" value={form.effectiveFrom} onChange={(e) => setForm({ ...form, effectiveFrom: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Effective To</Label>
                <Input type="date" value={form.effectiveTo} onChange={(e) => setForm({ ...form, effectiveTo: e.target.value })} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button onClick={save} disabled={saving}>{saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}{editId ? 'Update' : 'Create'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showReschedule} onOpenChange={setShowReschedule}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Reschedule Entry</DialogTitle></DialogHeader>
          {rescheduleEntry && (
            <div className="py-4 space-y-4">
              <p className="text-sm text-muted-foreground">
                Moving: {rescheduleEntry.subject.name} ({DAYS[rescheduleEntry.dayOfWeek]} {rescheduleEntry.startTime}-{rescheduleEntry.endTime})
              </p>
              <div className="space-y-2">
                <Label>New Day *</Label>
                <Select value={rescheduleForm.dayOfWeek} onValueChange={(v) => setRescheduleForm({ ...rescheduleForm, dayOfWeek: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {DAYS.map((d, i) => (<SelectItem key={i} value={String(i)}>{d}</SelectItem>))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>New Start *</Label>
                  <Input type="time" value={rescheduleForm.startTime} onChange={(e) => setRescheduleForm({ ...rescheduleForm, startTime: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>New End *</Label>
                  <Input type="time" value={rescheduleForm.endTime} onChange={(e) => setRescheduleForm({ ...rescheduleForm, endTime: e.target.value })} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Reason (optional)</Label>
                <Input value={rescheduleForm.reason} onChange={(e) => setRescheduleForm({ ...rescheduleForm, reason: e.target.value })} placeholder="Why is this being rescheduled?" />
              </div>
              <Button onClick={saveReschedule} disabled={saving}>{saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}Confirm Reschedule</Button>
            </div>
          )}
          <DialogFooter><Button variant="outline" onClick={() => setShowReschedule(false)}>Cancel</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showCancel} onOpenChange={setShowCancel}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Cancel Entry</DialogTitle></DialogHeader>
          {cancelEntry && (
            <div className="py-4 space-y-4">
              <p className="text-sm text-muted-foreground">
                Cancelling: {cancelEntry.subject.name} ({DAYS[cancelEntry.dayOfWeek]} {cancelEntry.startTime}-{cancelEntry.endTime})
              </p>
              <div className="space-y-2">
                <Label>Reason (optional)</Label>
                <Input value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} placeholder="Why is this being cancelled?" />
              </div>
              <Button variant="destructive" onClick={saveCancel}>Confirm Cancel</Button>
            </div>
          )}
          <DialogFooter><Button variant="outline" onClick={() => setShowCancel(false)}>Close</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
