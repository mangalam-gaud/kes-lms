import { useState, useEffect, useCallback } from 'react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Badge } from '../../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '../../components/ui/table';
import { Plus, Loader2, Power, PowerOff, TestTube, Trash2, RotateCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { formatDate } from '../../lib/utils';

const API_BASE = '/api/v1/ai';

function getCsrfToken() {
  const match = document.cookie.match(/(?:^|;\s*)csrf-token=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : undefined;
}

async function fetchApi(path: string, options?: RequestInit) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = getCsrfToken();
  if (token) headers['X-CSRF-Token'] = token;
  const res = await fetch(`${API_BASE}${path}`, { credentials: 'include', headers, ...options });
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || 'Request failed');
  return json;
}

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: 'bg-mint-500/15 text-mint-400 border border-mint-500/30',
  INACTIVE: 'bg-secondary text-muted-foreground border border-border',
  FAILED: 'bg-coral-500/15 text-[#fd8bad] border border-coral-500/30',
  DEGRADED: 'bg-[#ffcd35]/15 text-[#ffcd35] border border-[#ffcd35]/30',
  DISABLED: 'bg-coral-500/15 text-[#fd8bad] border border-coral-500/30',
};

type Tab = 'providers' | 'knowledge' | 'analytics';

interface AIProvider {
  id: string; providerName: string; displayName: string; baseUrl: string;
  chatEndpoint: string; modelName: string; priority: number; isEnabled: boolean;
  isActive: boolean; status: string; failureCount: number; lastHealthCheck: string;
  healthCheckInterval: number; createdAt: string; apiKeyMasked: string;
  _count: { sessions: number; events: number };
}

interface KnowledgeItem {
  id: string; title: string; type: string; status: string;
  fileName: string; fileSize: number; sourceUrl: string; createdAt: string;
  _count: { chunks: number };
}

interface AnalyticsData {
  totalProviders: number; activeProvider: string | null;
  totalChats: number; totalMessages: number;
  providerUsage: { providerName: string; count: number }[];
  averageResponseTime: number; totalKnowledge: number;
  knowledgeByType: { type: string; count: number }[];
  topQuestions: { question: string; count: number }[];
}

export default function AIPage() {
  const [tab, setTab] = useState<Tab>('providers');
  const [providers, setProviders] = useState<AIProvider[]>([]);
  const [knowledge, setKnowledge] = useState<KnowledgeItem[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({ providerName: '', displayName: '', apiKey: '', baseUrl: '', chatEndpoint: '', modelName: '', priority: 10, healthCheckInterval: 300 });
  const [saving, setSaving] = useState(false);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1 });
  const [kPage, setKPage] = useState(1);
  const [kMeta, setKMeta] = useState({ total: 0, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [kSearch, setKSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [kTypeFilter, setKTypeFilter] = useState('ALL');
  const [kStatusFilter, setKStatusFilter] = useState('ALL');
  const [showEvents, setShowEvents] = useState(false);
  const [events, setEvents] = useState<any[]>([]);
  const [eventsProvider, setEventsProvider] = useState('');

  const fetchProviders = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20', sortBy: 'priority', sortOrder: 'asc' });
      if (search) params.set('search', search);
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      const json = await fetchApi(`/providers?${params}`);
      setProviders(json.data || []);
      if (json.meta) setMeta(json.meta);
    } catch { toast.error('Failed to load providers'); } finally { setLoading(false); }
  }, [page, search, statusFilter]);

  const fetchKnowledge = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(kPage), limit: '20' });
      if (kSearch) params.set('search', kSearch);
      if (kTypeFilter !== 'ALL') params.set('type', kTypeFilter);
      if (kStatusFilter !== 'ALL') params.set('status', kStatusFilter);
      const json = await fetchApi(`/knowledge?${params}`);
      setKnowledge(json.data || []);
      if (json.meta) setKMeta(json.meta);
    } catch { toast.error('Failed to load knowledge'); } finally { setLoading(false); }
  }, [kPage, kSearch, kTypeFilter, kStatusFilter]);

  const fetchAnalytics = useCallback(async () => {
    try {
      const json = await fetchApi('/providers/analytics');
      if (json.success) setAnalytics(json.data);
    } catch { toast.error('Failed to load analytics'); }
  }, []);

  useEffect(() => {
    if (tab === 'providers') fetchProviders();
    else if (tab === 'knowledge') fetchKnowledge();
    else if (tab === 'analytics') fetchAnalytics();
  }, [tab, fetchProviders, fetchKnowledge, fetchAnalytics]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const body: any = { ...form };
      if (editId) {
        const upd: any = { displayName: body.displayName, baseUrl: body.baseUrl, chatEndpoint: body.chatEndpoint, modelName: body.modelName, priority: body.priority, isEnabled: true, healthCheckInterval: body.healthCheckInterval };
        if (body.apiKey) upd.apiKey = body.apiKey;
        await fetchApi(`/providers/${editId}`, { method: 'PUT', body: JSON.stringify(upd) });
        toast.success('Provider updated');
      } else {
        await fetchApi('/providers', { method: 'POST', body: JSON.stringify({ ...body, isActive: false }) });
        toast.success('Provider created');
      }
      setShowForm(false); setEditId(null); setForm({ providerName: '', displayName: '', apiKey: '', baseUrl: '', chatEndpoint: '', modelName: '', priority: 10, healthCheckInterval: 300 });
      fetchProviders();
    } catch (e: any) { toast.error(e.message); } finally { setSaving(false); }
  };

  const handleActivate = async (id: string) => {
    try { await fetchApi(`/providers/${id}/activate`, { method: 'POST' }); toast.success('Provider activated'); fetchProviders(); } catch (e: any) { toast.error(e.message); }
  };

  const handleDeactivate = async (id: string) => {
    try { await fetchApi(`/providers/${id}/deactivate`, { method: 'POST' }); toast.success('Provider deactivated'); fetchProviders(); } catch (e: any) { toast.error(e.message); }
  };

  const handleTest = async (id: string) => {
    try { const json = await fetchApi(`/providers/${id}/test`, { method: 'POST' }); toast(json.data.success ? 'Test successful' : `Test failed: ${json.data.message}`); fetchProviders(); } catch (e: any) { toast.error(e.message); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this provider?')) return;
    try { await fetchApi(`/providers/${id}`, { method: 'DELETE' }); toast.success('Provider deleted'); fetchProviders(); } catch (e: any) { toast.error(e.message); }
  };

  const handleViewEvents = async (id: string, name: string) => {
    try {
      const json = await fetchApi(`/providers/${id}/events`);
      setEvents(json.data || []);
      setEventsProvider(name);
      setShowEvents(true);
    } catch { toast.error('Failed to load events'); }
  };

  const handleDeleteKnowledge = async (id: string) => {
    if (!confirm('Delete this knowledge source?')) return;
    try { await fetchApi(`/knowledge/${id}`, { method: 'DELETE' }); toast.success('Knowledge deleted'); fetchKnowledge(); } catch (e: any) { toast.error(e.message); }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">AI Management</h1>

      <div className="flex gap-2 overflow-x-auto border-b pb-2">
        <button className={`whitespace-nowrap px-4 py-2 rounded-t ${tab === 'providers' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`} onClick={() => { setTab('providers'); setPage(1); }}>Providers</button>
        <button className={`whitespace-nowrap px-4 py-2 rounded-t ${tab === 'knowledge' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`} onClick={() => { setTab('knowledge'); setKPage(1); }}>Knowledge</button>
        <button className={`whitespace-nowrap px-4 py-2 rounded-t ${tab === 'analytics' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`} onClick={() => setTab('analytics')}>Analytics</button>
      </div>

      {tab === 'providers' && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <Input placeholder="Search providers..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} className="w-full sm:max-w-xs" />
            <Select value={statusFilter} onValueChange={v => { setStatusFilter(v); setPage(1); }}>
              <SelectTrigger className="w-full sm:max-w-[160px]"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Status</SelectItem>
                <SelectItem value="ACTIVE">Active</SelectItem>
                <SelectItem value="INACTIVE">Inactive</SelectItem>
                <SelectItem value="FAILED">Failed</SelectItem>
                <SelectItem value="DISABLED">Disabled</SelectItem>
              </SelectContent>
            </Select>
            <Button onClick={() => { setEditId(null); setForm({ providerName: '', displayName: '', apiKey: '', baseUrl: '', chatEndpoint: '', modelName: '', priority: 10, healthCheckInterval: 300 }); setShowForm(true); }}><Plus className="h-4 w-4 mr-2" />Add Provider</Button>
          </div>

          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Model</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Key</TableHead>
                    <TableHead>Last Check</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow><TableCell colSpan={7} className="text-center py-8"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></TableCell></TableRow>
                  ) : providers.length === 0 ? (
                    <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No providers found</TableCell></TableRow>
                  ) : providers.map(p => (
                    <TableRow key={p.id}>
                      <TableCell>
                        <div className="font-medium">{p.displayName}</div>
                        <div className="text-xs text-muted-foreground">{p.providerName}</div>
                      </TableCell>
                      <TableCell className="text-sm">{p.modelName || '-'}</TableCell>
                      <TableCell>{p.priority}</TableCell>
                      <TableCell><Badge className={STATUS_COLORS[p.status] || ''}>{p.status}</Badge></TableCell>
                      <TableCell className="text-xs font-mono">{p.apiKeyMasked || '***'}</TableCell>
                      <TableCell className="text-xs">{p.lastHealthCheck ? formatDate(p.lastHealthCheck) : '-'}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="outline" size="sm" onClick={() => handleViewEvents(p.id, p.displayName)} title="Events"><RotateCw className="h-3 w-3" /></Button>
                          {p.isActive ? (
                            <Button variant="outline" size="sm" onClick={() => handleDeactivate(p.id)} title="Deactivate"><PowerOff className="h-3 w-3 text-yellow-600" /></Button>
                          ) : (
                            <Button variant="outline" size="sm" onClick={() => handleActivate(p.id)} title="Activate" disabled={!p.isEnabled || p.status === 'DISABLED'}><Power className="h-3 w-3 text-mint-400" /></Button>
                          )}
                          <Button variant="outline" size="sm" onClick={() => handleTest(p.id)} title="Test"><TestTube className="h-3 w-3" /></Button>
                          <Button variant="outline" size="sm" onClick={() => handleDelete(p.id)} title="Delete"><Trash2 className="h-3 w-3 text-[#fd8bad]" /></Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {meta.totalPages > 1 && (
            <div className="flex justify-center gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
              <span className="py-2 text-sm">Page {page} of {meta.totalPages}</span>
              <Button variant="outline" size="sm" disabled={page >= meta.totalPages} onClick={() => setPage(p => p + 1)}>Next</Button>
            </div>
          )}

          <Dialog open={showForm} onOpenChange={setShowForm}>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader><DialogTitle>{editId ? 'Edit Provider' : 'Add Provider'}</DialogTitle><DialogDescription>Configure AI provider settings.</DialogDescription></DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div><Label>Provider Name *</Label><Input value={form.providerName} onChange={e => setForm(f => ({ ...f, providerName: e.target.value }))} disabled={!!editId} placeholder="e.g. openai" /></div>
                  <div><Label>Display Name *</Label><Input value={form.displayName} onChange={e => setForm(f => ({ ...f, displayName: e.target.value }))} placeholder="e.g. OpenAI GPT-4" /></div>
                </div>
                <div><Label>{editId ? 'API Key (leave blank to keep)' : 'API Key *'}</Label><Input value={form.apiKey} onChange={e => setForm(f => ({ ...f, apiKey: e.target.value }))} type="password" placeholder="sk-..." /></div>
                <div><Label>Base URL</Label><Input value={form.baseUrl} onChange={e => setForm(f => ({ ...f, baseUrl: e.target.value }))} placeholder="https://api.openai.com" /></div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div><Label>Chat Endpoint</Label><Input value={form.chatEndpoint} onChange={e => setForm(f => ({ ...f, chatEndpoint: e.target.value }))} placeholder="/v1/chat/completions" /></div>
                  <div><Label>Model Name</Label><Input value={form.modelName} onChange={e => setForm(f => ({ ...f, modelName: e.target.value }))} placeholder="gpt-4" /></div>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div><Label>Priority</Label><Input value={form.priority} onChange={e => setForm(f => ({ ...f, priority: Number(e.target.value) }))} type="number" min="1" max="100" /></div>
                  <div><Label>Health Check (sec)</Label><Input value={form.healthCheckInterval} onChange={e => setForm(f => ({ ...f, healthCheckInterval: Number(e.target.value) }))} type="number" min="60" max="3600" /></div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
                <Button onClick={handleSave} disabled={saving}>{saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}{editId ? 'Update' : 'Create'}</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog open={showEvents} onOpenChange={setShowEvents}>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader><DialogTitle>Events - {eventsProvider}</DialogTitle></DialogHeader>
              <div className="max-h-80 overflow-y-auto space-y-2">
                {events.length === 0 ? <p className="text-muted-foreground">No events</p> : events.map((e: any) => (
                  <div key={e.id} className="border rounded p-3 text-sm">
                    <div className="flex justify-between">
                      <Badge variant="outline">{e.eventType}</Badge>
                      <span className="text-xs text-muted-foreground">{formatDate(e.createdAt)}</span>
                    </div>
                    {e.message && <p className="mt-1 text-xs">{e.message}</p>}
                  </div>
                ))}
              </div>
            </DialogContent>
          </Dialog>
        </>
      )}

      {tab === 'knowledge' && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <Input placeholder="Search knowledge..." value={kSearch} onChange={e => { setKSearch(e.target.value); setKPage(1); }} className="w-full sm:max-w-xs" />
            <Select value={kTypeFilter} onValueChange={v => { setKTypeFilter(v); setKPage(1); }}>
              <SelectTrigger className="w-full sm:max-w-[160px]"><SelectValue placeholder="Type" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Types</SelectItem>
                <SelectItem value="DOCUMENT">Document</SelectItem>
                <SelectItem value="WEBSITE">Website</SelectItem>
                <SelectItem value="NOTE">Note</SelectItem>
                <SelectItem value="FAQ">FAQ</SelectItem>
              </SelectContent>
            </Select>
            <Select value={kStatusFilter} onValueChange={v => { setKStatusFilter(v); setKPage(1); }}>
              <SelectTrigger className="w-full sm:max-w-[160px]"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Status</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="PROCESSING">Processing</SelectItem>
                <SelectItem value="READY">Ready</SelectItem>
                <SelectItem value="FAILED">Failed</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>File / URL</TableHead>
                    <TableHead>Chunks</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow><TableCell colSpan={7} className="text-center py-8"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></TableCell></TableRow>
                  ) : knowledge.length === 0 ? (
                    <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No knowledge sources</TableCell></TableRow>
                  ) : knowledge.map(k => (
                    <TableRow key={k.id}>
                      <TableCell className="font-medium">{k.title}</TableCell>
                      <TableCell><Badge variant="outline">{k.type}</Badge></TableCell>
                      <TableCell><Badge className={k.status === 'READY' ? 'bg-mint-500/15 text-mint-400 border border-mint-500/30' : k.status === 'FAILED' ? 'bg-coral-500/15 text-[#fd8bad] border border-coral-500/30' : 'bg-[#ffcd35]/15 text-[#ffcd35] border border-[#ffcd35]/30'}>{k.status}</Badge></TableCell>
                      <TableCell className="text-xs max-w-[200px] truncate">{k.fileName || k.sourceUrl || '-'}</TableCell>
                      <TableCell>{k._count?.chunks || 0}</TableCell>
                      <TableCell className="text-xs">{formatDate(k.createdAt)}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="outline" size="sm" onClick={() => handleDeleteKnowledge(k.id)}><Trash2 className="h-3 w-3 text-[#fd8bad]" /></Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {kMeta.totalPages > 1 && (
            <div className="flex justify-center gap-2">
              <Button variant="outline" size="sm" disabled={kPage <= 1} onClick={() => setKPage(p => p - 1)}>Previous</Button>
              <span className="py-2 text-sm">Page {kPage} of {kMeta.totalPages}</span>
              <Button variant="outline" size="sm" disabled={kPage >= kMeta.totalPages} onClick={() => setKPage(p => p + 1)}>Next</Button>
            </div>
          )}
        </>
      )}

      {tab === 'analytics' && (
        <div className="grid gap-6 md:grid-cols-3">
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Total Providers</CardTitle></CardHeader><CardContent><p className="text-3xl font-bold">{analytics?.totalProviders ?? '-'}</p><p className="text-xs text-muted-foreground">Active: {analytics?.activeProvider || 'None'}</p></CardContent></Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Total Chats</CardTitle></CardHeader><CardContent><p className="text-3xl font-bold">{analytics?.totalChats ?? '-'}</p><p className="text-xs text-muted-foreground">{analytics?.totalMessages ?? 0} messages</p></CardContent></Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Knowledge Sources</CardTitle></CardHeader><CardContent><p className="text-3xl font-bold">{analytics?.totalKnowledge ?? '-'}</p><p className="text-xs text-muted-foreground">Across {analytics?.knowledgeByType?.length || 0} types</p></CardContent></Card>

          <Card className="md:col-span-3"><CardHeader><CardTitle>Provider Usage</CardTitle></CardHeader><CardContent>
            {analytics?.providerUsage?.length ? (
              <div className="space-y-2">{analytics.providerUsage.map(p => (
                <div key={p.providerName} className="flex justify-between items-center"><span>{p.providerName}</span><Badge>{p.count} sessions</Badge></div>
              ))}</div>
            ) : <p className="text-muted-foreground">No usage data</p>}
          </CardContent></Card>

          <Card className="md:col-span-3"><CardHeader><CardTitle>Top Questions</CardTitle></CardHeader><CardContent>
            {analytics?.topQuestions?.length ? (
              <div className="space-y-2">{analytics.topQuestions.map((q, i) => (
                <div key={i} className="flex items-center justify-between gap-3 text-sm"><span className="min-w-0 truncate">{q.question}</span><Badge variant="outline" className="shrink-0">{q.count} times</Badge></div>
              ))}</div>
            ) : <p className="text-muted-foreground">No questions yet</p>}
          </CardContent></Card>

          <Card className="md:col-span-3"><CardHeader><CardTitle>Knowledge by Type</CardTitle></CardHeader><CardContent>
            {analytics?.knowledgeByType?.length ? (
              <div className="space-y-2">{analytics.knowledgeByType.map(k => (
                <div key={k.type} className="flex items-center justify-between gap-3"><span className="min-w-0 truncate">{k.type}</span><Badge variant="outline" className="shrink-0">{k.count}</Badge></div>
              ))}</div>
            ) : <p className="text-muted-foreground">No knowledge sources</p>}
          </CardContent></Card>
        </div>
      )}
    </div>
  );
}
