import { useState, useEffect } from 'react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Badge } from '../../components/ui/badge';
import {
  Card, CardContent, CardHeader, CardTitle,
} from '../../components/ui/card';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '../../components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '../../components/ui/select';
import {
  Table, TableHeader, TableBody, TableHead, TableRow, TableCell,
} from '../../components/ui/table';
import { Plus, Pencil, Trash2, Search, Loader2 } from 'lucide-react';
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

interface Holiday {
  id: string; title: string; description?: string;
  startDate: string; endDate: string; type: string; status: string;
  createdAt: string;
}

const TYPE_OPTIONS = ['PUBLIC_HOLIDAY', 'INSTITUTE_HOLIDAY', 'EMERGENCY_CLOSURE', 'SPECIAL_EVENT'] as const;
const STATUS_OPTIONS = ['ALL', 'ACTIVE', 'CANCELLED'] as const;

const typeBadgeVariant: Record<string, 'success' | 'secondary' | 'destructive' | 'default' | 'warning'> = {
  PUBLIC_HOLIDAY: 'default', INSTITUTE_HOLIDAY: 'secondary', EMERGENCY_CLOSURE: 'destructive', SPECIAL_EVENT: 'warning',
};

const statusBadgeVariant: Record<string, 'success' | 'secondary' | 'destructive'> = {
  ACTIVE: 'success', CANCELLED: 'destructive',
};

export default function HolidaysPage() {
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (statusFilter !== 'ALL') params.set('status', statusFilter);
    setLoading(true);
    fetch(`${API_BASE}/holidays?${params.toString()}`, { credentials: 'include' })
      .then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.error); setHolidays(j.data || []); })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, [search, statusFilter]);

  function openCreate() {
    setEditId(null);
    setForm({ title: '', description: '', startDate: '', endDate: '', type: 'PUBLIC_HOLIDAY', status: 'ACTIVE' });
    setShowForm(true);
  }

  function openEdit(h: Holiday) {
    setEditId(h.id);
    setForm({
      title: h.title, description: h.description || '',
      startDate: h.startDate.split('T')[0], endDate: h.endDate.split('T')[0],
      type: h.type, status: h.status,
    });
    setShowForm(true);
  }

  async function save() {
    setSaving(true);
    try {
      const body: Record<string, any> = { ...form };
      if (!body.description) delete body.description;
      if (editId) {
        await fetchApi(`/holidays/${editId}`, { method: 'PUT', body: JSON.stringify(body) });
        toast.success('Holiday updated');
      } else {
        await fetchApi('/holidays', { method: 'POST', body: JSON.stringify(body) });
        toast.success('Holiday created');
      }
      setShowForm(false);
      window.location.reload();
    } catch (err: any) { toast.error(err.message); }
    finally { setSaving(false); }
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this holiday?')) return;
    try { await fetchApi(`/holidays/${id}`, { method: 'DELETE' }); toast.success('Holiday deleted'); window.location.reload(); }
    catch (err: any) { toast.error(err.message); }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-foreground/15 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="editorial-kicker text-brass flex items-center gap-2">
            <span className="inline-block h-px w-5 bg-brass" aria-hidden="true" />
            <span>Academic calendar · Closures</span>
          </p>
          <h1 className="font-display text-[30px] font-medium leading-[1.1] tracking-[-0.025em] text-foreground sm:text-[34px]">
            Holiday management
          </h1>
        </div>
        <Button onClick={openCreate} className="w-fit"><Plus className="h-4 w-4" /> Add Holiday</Button>
      </div>

      <Card>
        <CardHeader><CardTitle>Filters</CardTitle></CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3 items-end">
            <div className="relative w-full sm:flex-1 sm:min-w-[200px]">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search holidays..." className="pl-10" value={search}
                onChange={(e) => setSearch(e.target.value)} />
            </div>
            <div className="w-full sm:w-36">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((s) => (<SelectItem key={s} value={s}>{s}</SelectItem>))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Start Date</TableHead>
                <TableHead>End Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></TableCell></TableRow>
              ) : holidays.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No holidays found</TableCell></TableRow>
              ) : holidays.map((h) => (
                <TableRow key={h.id}>
                  <TableCell className="font-medium">{h.title}</TableCell>
                  <TableCell><Badge variant={typeBadgeVariant[h.type] || 'default'}>{h.type.replace('_', ' ')}</Badge></TableCell>
                  <TableCell>{new Date(h.startDate).toLocaleDateString()}</TableCell>
                  <TableCell>{new Date(h.endDate).toLocaleDateString()}</TableCell>
                  <TableCell><Badge variant={statusBadgeVariant[h.status] || 'default'}>{h.status}</Badge></TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(h)}><Pencil className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(h.id)}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editId ? 'Edit Holiday' : 'Create Holiday'}</DialogTitle></DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title *</Label>
              <Input id="title" value={form.title || ''} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Input id="description" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="startDate">Start Date *</Label>
                <Input id="startDate" type="date" value={form.startDate || ''} onChange={(e) => setForm({ ...form, startDate: e.target.value })} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="endDate">End Date *</Label>
                <Input id="endDate" type="date" value={form.endDate || ''} onChange={(e) => setForm({ ...form, endDate: e.target.value })} required />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Type *</Label>
                <Select value={form.type || 'PUBLIC_HOLIDAY'} onValueChange={(v) => setForm({ ...form, type: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {TYPE_OPTIONS.map((t) => (<SelectItem key={t} value={t}>{t.replace('_', ' ')}</SelectItem>))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={form.status || 'ACTIVE'} onValueChange={(v) => setForm({ ...form, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ACTIVE">ACTIVE</SelectItem>
                    <SelectItem value="CANCELLED">CANCELLED</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button onClick={save} disabled={saving}>{saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}{editId ? 'Update' : 'Create'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
