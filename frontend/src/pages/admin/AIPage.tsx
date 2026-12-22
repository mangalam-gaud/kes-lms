import { useState, useEffect, useCallback, useMemo } from 'react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Badge } from '../../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '../../components/ui/table';
import {
  AlertTriangle,
  ArrowRightLeft,
  Check,
  KeyRound,
  Layers,
  Loader2,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  RotateCw,
  Search,
  ShieldCheck,
  Sparkles,
  TestTube,
  Trash2,
  Wrench,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { cn, formatDate } from '../../lib/utils';
import {
  AI_PROVIDERS_CATALOG,
  AI_PROVIDER_CATEGORIES,
  CUSTOM_PROVIDER_ID,
  type AIProviderCategory,
  type AIProviderPreset,
} from './aiProvidersCatalog';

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
  if (!res.ok) throw new Error(json.message || json.error || 'Request failed');
  return json;
}

const ERROR_CATEGORY_META: Record<string, { label: string; className: string }> = {
  EXPIRED_KEY: { label: 'Expired / Invalid Key', className: 'bg-oxblood-500/10 text-oxblood-600 dark:text-oxblood-300 border border-oxblood-500/30' },
  AUTH_FAILED: { label: 'Auth Rejected (403)', className: 'bg-oxblood-500/10 text-oxblood-600 dark:text-oxblood-300 border border-oxblood-500/30' },
  RATE_LIMITED: { label: 'Rate Limited (429)', className: 'bg-brass-500/15 text-brass-700 dark:text-brass-300 border border-brass-500/35' },
  TIMEOUT: { label: 'Timeout', className: 'bg-brass-500/15 text-brass-700 dark:text-brass-300 border border-brass-500/35' },
  NETWORK_ERROR: { label: 'Network Error', className: 'bg-brass-500/15 text-brass-700 dark:text-brass-300 border border-brass-500/35' },
  SERVER_ERROR: { label: 'Provider Error', className: 'bg-oxblood-500/10 text-oxblood-600 dark:text-oxblood-300 border border-oxblood-500/30' },
};

const EMPTY_FORM = {
  providerName: '',
  displayName: '',
  apiKey: '',
  baseUrl: '',
  chatEndpoint: '/v1/chat/completions',
  modelName: '',
  priority: 10,
  healthCheckInterval: 300,
  joinQueue: true,
};

type MainTab = 'providers' | 'knowledge' | 'analytics';
type QueueSubTab = 'active' | 'errors' | 'standby';

interface ActiveQueueItem {
  slot: number;
  id: string;
  providerName: string;
  displayName: string;
  family: string;
  modelName: string | null;
  baseUrl: string | null;
  chatEndpoint: string | null;
  priority: number;
  status: string;
  isActive: boolean;
  isEnabled: boolean;
  failureCount: number;
  lastUsedAt: string | null;
  lastHealthCheck: string | null;
  apiKeyMasked: string;
  requestsInWindow: number;
  maxRequestsPerMinute: number;
  isNextUp: boolean;
  sessionsCount: number;
}

interface ErrorQueueItem {
  id: string;
  providerName: string;
  displayName: string;
  family: string;
  modelName: string | null;
  baseUrl: string | null;
  chatEndpoint: string | null;
  priority: number;
  status: string;
  failureCount: number;
  lastHealthCheck: string | null;
  apiKeyMasked: string;
  errorCategory: string;
  httpStatus: number | null;
  errorMessage: string;
  quarantinedAt: string;
}

interface StandbyQueueItem {
  id: string;
  providerName: string;
  displayName: string;
  family: string;
  modelName: string | null;
  baseUrl: string | null;
  chatEndpoint: string | null;
  priority: number;
  status: string;
  isEnabled: boolean;
  failureCount: number;
  lastHealthCheck: string | null;
  apiKeyMasked: string;
}

interface QueueSnapshot {
  activeQueue: ActiveQueueItem[];
  errorQueue: ErrorQueueItem[];
  standbyQueue: StandbyQueueItem[];
  familyCounts: Record<string, number>;
  stats: {
    totalSaved: number;
    activeCount: number;
    minSlots: number;
    maxSlots: number;
    maxKeysPerProvider: number;
    maxBatchKeys: number;
    errorCount: number;
    expiredCount: number;
    rateLimitedCount: number;
    standbyCount: number;
    nextProviderId: string | null;
    nextProviderName: string | null;
    lastServedId: string | null;
    totalRotations: number;
    requestsPerKeyPerMinuteLimit: number;
  };
  guardrails: {
    ssrfProtection: boolean;
    httpsRequired: boolean;
    encryptionAtRest: string;
    autoQuarantineOnErrors: string[];
    promptLengthLimit: number;
    outputTokenLimit: number;
    outputSecretRedaction: boolean;
  };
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

interface BatchKeyRow {
  label: string;
  apiKey: string;
  modelName: string;
}

export default function AIPage() {
  const [tab, setTab] = useState<MainTab>('providers');
  const [queueTab, setQueueTab] = useState<QueueSubTab>('active');
  const [snapshot, setSnapshot] = useState<QueueSnapshot | null>(null);
  const [knowledge, setKnowledge] = useState<KnowledgeItem[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [testingRotation, setTestingRotation] = useState(false);
  const [retryingAll, setRetryingAll] = useState(false);

  // Single Add / Edit dialog
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [selectedPresetId, setSelectedPresetId] = useState<string>('gemini');
  const [modalCatalogSearch, setModalCatalogSearch] = useState('');
  const [modalCategory, setModalCategory] = useState<'ALL' | AIProviderCategory>('ALL');
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  // Multi-key Batch dialog (up to 10 keys)
  const [showBatch, setShowBatch] = useState(false);
  const [batchPresetId, setBatchPresetId] = useState<string>('gemini');
  const [batchBaseProvider, setBatchBaseProvider] = useState('gemini');
  const [batchDisplayPrefix, setBatchDisplayPrefix] = useState('Gemini');
  const [batchBaseUrl, setBatchBaseUrl] = useState(AI_PROVIDERS_CATALOG[0].baseUrl);
  const [batchChatEndpoint, setBatchChatEndpoint] = useState(AI_PROVIDERS_CATALOG[0].chatEndpoint);
  const [batchModel, setBatchModel] = useState(AI_PROVIDERS_CATALOG[0].defaultModel);
  const [batchPriority, setBatchPriority] = useState(10);
  const [batchJoinQueue, setBatchJoinQueue] = useState(true);
  const [batchBulkText, setBatchBulkText] = useState('');
  const [batchRows, setBatchRows] = useState<BatchKeyRow[]>([
    { label: 'Gemini 1', apiKey: '', modelName: '' },
    { label: 'Gemini 2', apiKey: '', modelName: '' },
  ]);
  const [batchSaving, setBatchSaving] = useState(false);

  // Directory search & filter
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogCategory, setCatalogCategory] = useState<'ALL' | AIProviderCategory>('ALL');

  // Knowledge tab
  const [kPage, setKPage] = useState(1);
  const [kMeta, setKMeta] = useState({ total: 0, totalPages: 1 });
  const [kSearch, setKSearch] = useState('');
  const [kTypeFilter, setKTypeFilter] = useState('ALL');
  const [kStatusFilter, setKStatusFilter] = useState('ALL');

  // Events modal
  const [showEvents, setShowEvents] = useState(false);
  const [events, setEvents] = useState<any[]>([]);
  const [eventsProvider, setEventsProvider] = useState('');

  const selectedPreset = useMemo(
    () => AI_PROVIDERS_CATALOG.find((p) => p.id === selectedPresetId) || null,
    [selectedPresetId]
  );

  const selectedBatchPreset = useMemo(
    () => AI_PROVIDERS_CATALOG.find((p) => p.id === batchPresetId) || null,
    [batchPresetId]
  );

  const filterCatalog = useCallback((query: string, category: 'ALL' | AIProviderCategory) => {
    const q = query.trim().toLowerCase();
    return AI_PROVIDERS_CATALOG.filter((item) => {
      if (category !== 'ALL' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.displayName.toLowerCase().includes(q) ||
        item.providerName.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.defaultModel.toLowerCase().includes(q)
      );
    });
  }, []);

  const filteredModalCatalog = useMemo(
    () => filterCatalog(modalCatalogSearch, modalCategory),
    [filterCatalog, modalCatalogSearch, modalCategory]
  );

  const filteredDirectoryCatalog = useMemo(
    () => filterCatalog(catalogSearch, catalogCategory),
    [filterCatalog, catalogSearch, catalogCategory]
  );

  const fetchQueue = useCallback(async () => {
    setLoading(true);
    try {
      const json = await fetchApi('/queue');
      setSnapshot(json.data);
    } catch {
      toast.error('Failed to load AI round-robin queue');
    } finally {
      setLoading(false);
    }
  }, []);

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
    } catch {
      toast.error('Failed to load knowledge');
    } finally {
      setLoading(false);
    }
  }, [kPage, kSearch, kTypeFilter, kStatusFilter]);

  const fetchAnalytics = useCallback(async () => {
    try {
      const json = await fetchApi('/providers/analytics');
      if (json.success) setAnalytics(json.data);
    } catch {
      toast.error('Failed to load analytics');
    }
  }, []);

  useEffect(() => {
    if (tab === 'providers') fetchQueue();
    else if (tab === 'knowledge') fetchKnowledge();
    else if (tab === 'analytics') fetchAnalytics();
  }, [tab, fetchQueue, fetchKnowledge, fetchAnalytics]);

  const applyPreset = (preset: AIProviderPreset) => {
    const existingCount = snapshot?.familyCounts?.[preset.providerName] || 0;
    const nextNum = existingCount + 1;
    setSelectedPresetId(preset.id);
    setForm((prev) => ({
      ...prev,
      providerName: existingCount > 0 ? `${preset.providerName}-${nextNum}` : preset.providerName,
      displayName: existingCount > 0 ? `${preset.displayName} ${nextNum}` : preset.displayName,
      baseUrl: preset.baseUrl,
      chatEndpoint: preset.chatEndpoint,
      modelName: preset.defaultModel,
      apiKey: '',
      joinQueue: true,
    }));
  };

  const selectCustomProvider = () => {
    setSelectedPresetId(CUSTOM_PROVIDER_ID);
    setForm({ ...EMPTY_FORM, baseUrl: '', modelName: '' });
  };

  const openAddDialog = (preset?: AIProviderPreset | 'custom') => {
    setEditId(null);
    setModalCatalogSearch('');
    setModalCategory('ALL');
    if (preset === 'custom') selectCustomProvider();
    else if (preset) applyPreset(preset);
    else applyPreset(AI_PROVIDERS_CATALOG[0]);
    setShowForm(true);
  };

  const openEditDialog = (item: {
    id: string;
    providerName: string;
    displayName: string;
    baseUrl: string | null;
    chatEndpoint: string | null;
    modelName: string | null;
    priority: number;
  }) => {
    setEditId(item.id);
    const matched = AI_PROVIDERS_CATALOG.find(
      (p) =>
        item.providerName.toLowerCase() === p.providerName.toLowerCase() ||
        item.providerName.toLowerCase().startsWith(`${p.providerName.toLowerCase()}-`)
    );
    setSelectedPresetId(matched ? matched.id : CUSTOM_PROVIDER_ID);
    setForm({
      providerName: item.providerName,
      displayName: item.displayName,
      apiKey: '',
      baseUrl: item.baseUrl || '',
      chatEndpoint: item.chatEndpoint || '/v1/chat/completions',
      modelName: item.modelName || '',
      priority: item.priority ?? 10,
      healthCheckInterval: 300,
      joinQueue: true,
    });
    setShowForm(true);
  };

  const openBatchDialog = (preset?: AIProviderPreset | 'custom') => {
    const target = preset && preset !== 'custom' ? preset : AI_PROVIDERS_CATALOG[0];
    if (preset === 'custom') {
      setBatchPresetId(CUSTOM_PROVIDER_ID);
      setBatchBaseProvider('');
      setBatchDisplayPrefix('Custom AI');
      setBatchBaseUrl('');
      setBatchChatEndpoint('/v1/chat/completions');
      setBatchModel('');
      setBatchRows([
        { label: 'Custom AI 1', apiKey: '', modelName: '' },
        { label: 'Custom AI 2', apiKey: '', modelName: '' },
      ]);
    } else {
      const existingCount = snapshot?.familyCounts?.[target.providerName] || 0;
      const prefix = target.displayName.replace(/^Google\s+/, '').replace(/^Alibaba\s+/, '');
      setBatchPresetId(target.id);
      setBatchBaseProvider(target.providerName);
      setBatchDisplayPrefix(prefix);
      setBatchBaseUrl(target.baseUrl);
      setBatchChatEndpoint(target.chatEndpoint);
      setBatchModel(target.defaultModel);
      setBatchRows([
        { label: `${prefix} ${existingCount + 1}`, apiKey: '', modelName: '' },
        { label: `${prefix} ${existingCount + 2}`, apiKey: '', modelName: '' },
      ]);
    }
    setBatchBulkText('');
    setBatchJoinQueue(true);
    setBatchPriority(10);
    setShowBatch(true);
  };

  const handleBatchPresetChange = (id: string) => {
    if (id === CUSTOM_PROVIDER_ID) {
      openBatchDialog('custom');
      return;
    }
    const preset = AI_PROVIDERS_CATALOG.find((p) => p.id === id);
    if (!preset) return;
    const existingCount = snapshot?.familyCounts?.[preset.providerName] || 0;
    const prefix = preset.displayName.replace(/^Google\s+/, '').replace(/^Alibaba\s+/, '');
    setBatchPresetId(preset.id);
    setBatchBaseProvider(preset.providerName);
    setBatchDisplayPrefix(prefix);
    setBatchBaseUrl(preset.baseUrl);
    setBatchChatEndpoint(preset.chatEndpoint);
    setBatchModel(preset.defaultModel);
    setBatchRows((rows) =>
      rows.map((r, i) => ({
        ...r,
        label: `${prefix} ${existingCount + i + 1}`,
      }))
    );
  };

  const handleImportBulkKeys = () => {
    const keys = batchBulkText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 10);
    if (keys.length === 0) {
      toast.error('Paste at least 1 API key (one per line)');
      return;
    }
    const existingCount = snapshot?.familyCounts?.[batchBaseProvider] || 0;
    const prefix = batchDisplayPrefix.trim() || 'Key';
    setBatchRows(
      keys.map((apiKey, idx) => ({
        label: `${prefix} ${existingCount + idx + 1}`,
        apiKey,
        modelName: '',
      }))
    );
    setBatchBulkText('');
    toast.success(`Loaded ${keys.length} key(s) into rows`);
  };

  const handleSave = async () => {
    if (!form.providerName.trim() || !form.displayName.trim()) {
      toast.error('Provider ID and Display Name are required');
      return;
    }
    if (!editId && !form.apiKey.trim()) {
      toast.error('API key is required');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        providerName: form.providerName.trim(),
        displayName: form.displayName.trim(),
        apiKey: form.apiKey.trim(),
        baseUrl: form.baseUrl.trim(),
        chatEndpoint: form.chatEndpoint.trim(),
        modelName: form.modelName.trim(),
        priority: form.priority,
        healthCheckInterval: form.healthCheckInterval,
        joinQueue: form.joinQueue,
      };
      if (editId) {
        const upd: Record<string, unknown> = {
          displayName: payload.displayName,
          baseUrl: payload.baseUrl,
          chatEndpoint: payload.chatEndpoint,
          modelName: payload.modelName,
          priority: payload.priority,
          healthCheckInterval: payload.healthCheckInterval,
        };
        if (payload.apiKey) upd.apiKey = payload.apiKey;
        await fetchApi(`/providers/${editId}`, { method: 'PUT', body: JSON.stringify(upd) });
        toast.success(payload.apiKey ? 'Key replaced & updated' : 'Provider updated');
      } else {
        await fetchApi('/providers', { method: 'POST', body: JSON.stringify(payload) });
        toast.success(payload.joinQueue ? 'Added to round-robin queue' : 'Saved to standby');
      }
      setShowForm(false);
      setEditId(null);
      setForm(EMPTY_FORM);
      fetchQueue();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleBatchSave = async () => {
    const validEntries = batchRows
      .map((r) => ({
        label: r.label.trim() || undefined,
        apiKey: r.apiKey.trim(),
        modelName: r.modelName.trim() || undefined,
      }))
      .filter((e) => e.apiKey.length > 0);

    if (!batchBaseProvider.trim() || !batchDisplayPrefix.trim()) {
      toast.error('Provider ID prefix and display name prefix are required');
      return;
    }
    if (validEntries.length === 0) {
      toast.error('Enter at least 1 API key');
      return;
    }

    setBatchSaving(true);
    try {
      const json = await fetchApi('/providers/batch', {
        method: 'POST',
        body: JSON.stringify({
          baseProviderName: batchBaseProvider.trim(),
          displayPrefix: batchDisplayPrefix.trim(),
          baseUrl: batchBaseUrl.trim(),
          chatEndpoint: batchChatEndpoint.trim(),
          modelName: batchModel.trim(),
          priority: batchPriority,
          joinQueue: batchJoinQueue,
          entries: validEntries,
        }),
      });
      const d = json.data;
      toast.success(
        `Added ${d.count} key(s) (${d.addedToQueue} active in round-robin${
          d.standbyOverflow?.length ? `, ${d.standbyOverflow.length} placed in standby` : ''
        })`
      );
      setShowBatch(false);
      fetchQueue();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBatchSaving(false);
    }
  };

  const runAction = async (id: string, fn: () => Promise<void>) => {
    setBusyId(id);
    try {
      await fn();
      await fetchQueue();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleTest = (id: string) =>
    runAction(id, async () => {
      const json = await fetchApi(`/providers/${id}/test`, { method: 'POST' });
      if (json.data.success) {
        toast.success(json.data.message);
      } else {
        toast.error(`Moved to Error Queue: ${json.data.message}`);
      }
    });

  const handleJoinQueue = (id: string) =>
    runAction(id, async () => {
      await fetchApi(`/providers/${id}/queue/join`, { method: 'POST' });
      toast.success('Added to active round-robin queue');
    });

  const handleRemoveFromQueue = (id: string) =>
    runAction(id, async () => {
      await fetchApi(`/providers/${id}/queue/remove`, { method: 'POST' });
      toast.success('Moved to standby');
    });

  const handleRetryOne = (id: string) =>
    runAction(id, async () => {
      const json = await fetchApi(`/providers/${id}/queue/retry`, { method: 'POST' });
      if (json.data.restored) {
        toast.success(json.data.message);
      } else {
        toast.error(json.data.message);
      }
    });

  const handleRetryAll = async () => {
    setRetryingAll(true);
    try {
      const json = await fetchApi('/providers/queue/retry-all', { method: 'POST' });
      const { tested, restoredCount } = json.data;
      if (tested === 0) toast('Error queue is empty');
      else toast.success(`Tested ${tested} key(s): ${restoredCount} restored to queue`);
      fetchQueue();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setRetryingAll(false);
    }
  };

  const handleTestRotation = async () => {
    setTestingRotation(true);
    try {
      const json = await fetchApi('/providers/queue/test-rotation', { method: 'POST' });
      if (json.data.success) {
        toast.success(
          `Served by "${json.data.servedBy}"${json.data.failedOver ? ' (after automatic failover!)' : ''}`
        );
      } else {
        toast.error(json.data.message);
      }
      fetchQueue();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setTestingRotation(false);
    }
  };

  const handleDelete = (id: string, name: string) => {
    if (!confirm(`Delete "${name}" permanently?`)) return;
    void runAction(id, async () => {
      await fetchApi(`/providers/${id}`, { method: 'DELETE' });
      toast.success('Key deleted');
    });
  };

  const handleViewEvents = async (id: string, name: string) => {
    try {
      const json = await fetchApi(`/providers/${id}/events`);
      setEvents(json.data || []);
      setEventsProvider(name);
      setShowEvents(true);
    } catch {
      toast.error('Failed to load events');
    }
  };

  const handleDeleteKnowledge = async (id: string) => {
    if (!confirm('Delete this knowledge source?')) return;
    try {
      await fetchApi(`/knowledge/${id}`, { method: 'DELETE' });
      toast.success('Knowledge deleted');
      fetchKnowledge();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const stats = snapshot?.stats;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-foreground/15 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="editorial-kicker text-brass flex items-center gap-2">
            <span className="inline-block h-px w-5 bg-brass" aria-hidden="true" />
            <span>Intelligence · Key rotation ledger</span>
          </p>
          <h1 className="font-display text-[30px] font-medium leading-[1.1] tracking-[-0.025em] text-foreground sm:text-[34px]">
            AI management &amp; pool
          </h1>
          <p className="max-w-2xl text-[13.5px] text-muted-foreground">
            Run 1 to 20 active keys simultaneously in round-robin rotation (up to 10 keys per provider), with automatic quarantine on errors or expired keys.
          </p>
        </div>
        {tab === 'providers' && (
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => openBatchDialog()}>
              <Layers className="h-4 w-4" />
              Add Multiple Keys (1–10)
            </Button>
            <Button onClick={() => openAddDialog()}>
              <Plus className="h-4 w-4" />
              Add Provider
            </Button>
          </div>
        )}
      </div>

      <div className="flex gap-6 overflow-x-auto border-b border-border scrollbar-hide">
        <button className={`whitespace-nowrap border-b-2 pb-2.5 font-mono text-[11.5px] uppercase tracking-[0.08em] transition-colors ${tab === 'providers' ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'}`} onClick={() => setTab('providers')}>
          Providers &amp; Queues
        </button>
        <button className={`whitespace-nowrap border-b-2 pb-2.5 font-mono text-[11.5px] uppercase tracking-[0.08em] transition-colors ${tab === 'knowledge' ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'}`} onClick={() => { setTab('knowledge'); setKPage(1); }}>
          Knowledge
        </button>
        <button className={`whitespace-nowrap border-b-2 pb-2.5 font-mono text-[11.5px] uppercase tracking-[0.08em] transition-colors ${tab === 'analytics' ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'}`} onClick={() => setTab('analytics')}>
          Analytics
        </button>
      </div>

      {tab === 'providers' && (
        <>
          {/* Live Queue KPI Strip */}
          <div className="grid grid-cols-2 divide-x divide-y divide-border border-b border-foreground/15 lg:grid-cols-4 lg:divide-y-0">
            <div className="flex flex-col justify-between gap-3 px-4 py-4">
              <div className="flex items-center justify-between gap-2">
                <span className="editorial-kicker text-muted-foreground">Active round-robin</span>
                <ArrowRightLeft className="h-3.5 w-3.5 text-brass/80" />
              </div>
              <div>
                <p className="font-display text-[32px] font-medium leading-none tabular-nums text-foreground">
                  {stats ? `${stats.activeCount} / ${stats.maxSlots}` : '—'}
                </p>
                <p className="mt-1 truncate font-mono text-[11px] text-muted-foreground">
                  {stats?.activeCount
                    ? `Next: ${stats.nextProviderName || '—'}`
                    : 'Min 1 key needed to rotate'}
                </p>
              </div>
            </div>

            <div className={cn('flex flex-col justify-between gap-3 px-4 py-4', stats && stats.errorCount > 0 && 'bg-oxblood-500/5')}>
              <div className="flex items-center justify-between gap-2">
                <span className="editorial-kicker text-muted-foreground">Error / expired</span>
                <AlertTriangle className={cn('h-3.5 w-3.5', stats && stats.errorCount > 0 ? 'text-oxblood-600 dark:text-oxblood-300' : 'text-brass/80')} />
              </div>
              <div>
                <p className={cn('font-display text-[32px] font-medium leading-none tabular-nums', stats && stats.errorCount > 0 ? 'text-oxblood-600 dark:text-oxblood-300' : 'text-foreground')}>
                  {stats?.errorCount ?? '—'}
                </p>
                <p className="mt-1 truncate font-mono text-[11px] text-muted-foreground">
                  {stats ? `${stats.expiredCount} expired · ${stats.rateLimitedCount} rate-limited` : 'Auto-quarantined keys'}
                </p>
              </div>
            </div>

            <div className="flex flex-col justify-between gap-3 px-4 py-4">
              <div className="flex items-center justify-between gap-2">
                <span className="editorial-kicker text-muted-foreground">Standby keys</span>
                <KeyRound className="h-3.5 w-3.5 text-brass/80" />
              </div>
              <div>
                <p className="font-display text-[32px] font-medium leading-none tabular-nums text-foreground">{stats?.standbyCount ?? '—'}</p>
                <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                  Max {stats?.maxKeysPerProvider ?? 10} keys / provider
                </p>
              </div>
            </div>

            <div className="flex flex-col justify-between gap-3 px-4 py-4">
              <div className="flex items-center justify-between gap-2">
                <span className="editorial-kicker text-muted-foreground">Round-robin calls</span>
                <ShieldCheck className="h-3.5 w-3.5 text-pine-600 dark:text-pine-300" />
              </div>
              <div>
                <p className="font-display text-[32px] font-medium leading-none tabular-nums text-pine-600 dark:text-pine-300">{stats?.totalRotations ?? 0}</p>
                <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                  Guardrail: {stats?.requestsPerKeyPerMinuteLimit ?? 60} req/min/key
                </p>
              </div>
            </div>
          </div>

          {/* Queue Management Panel */}
          <Card>
            <CardHeader className="space-y-3 border-b border-border">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setQueueTab('active')}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-sm border px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.06em] transition-colors',
                      queueTab === 'active'
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border bg-background text-muted-foreground hover:text-foreground'
                    )}
                  >
                    <ArrowRightLeft className="h-3.5 w-3.5" />
                    <span>Active Queue ({snapshot?.activeQueue.length ?? 0})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setQueueTab('errors')}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-sm border px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.06em] transition-colors',
                      queueTab === 'errors'
                        ? 'border-destructive bg-destructive text-destructive-foreground'
                        : snapshot && snapshot.errorQueue.length > 0
                        ? 'border-oxblood-500/40 bg-oxblood-500/10 text-oxblood-600 dark:text-oxblood-300'
                        : 'border-border bg-background text-muted-foreground hover:text-foreground'
                    )}
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    <span>Error / Expired ({snapshot?.errorQueue.length ?? 0})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setQueueTab('standby')}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-sm border px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.06em] transition-colors',
                      queueTab === 'standby'
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border bg-background text-muted-foreground hover:text-foreground'
                    )}
                  >
                    <Pause className="h-3.5 w-3.5" />
                    <span>Standby ({snapshot?.standbyQueue.length ?? 0})</span>
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {queueTab === 'active' && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={testingRotation || !snapshot?.activeQueue.length}
                      onClick={handleTestRotation}
                    >
                      {testingRotation ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" /> : <Play className="h-3.5 w-3.5 mr-1.5" />}
                      Test Next in Rotation
                    </Button>
                  )}
                  {queueTab === 'errors' && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={retryingAll || !snapshot?.errorQueue.length}
                      onClick={handleRetryAll}
                    >
                      {retryingAll ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" /> : <RefreshCw className="h-3.5 w-3.5 mr-1.5" />}
                      Retry All Failed
                    </Button>
                  )}
                  <Button variant="outline" size="sm" onClick={fetchQueue} disabled={loading}>
                    <RotateCw className={cn('h-3.5 w-3.5 mr-1.5', loading && 'animate-spin')} />
                    Refresh
                  </Button>
                </div>
              </div>

              {queueTab === 'active' && (
                <p className="text-xs text-muted-foreground">
                  {snapshot?.activeQueue.length
                    ? `Rotating dynamically across your ${snapshot.activeQueue.length} active key(s) — works cleanly with 1, 2, 3, or up to 20 keys. Any failing, rate-limited, or expired key is automatically removed from rotation and sent to the Error / Expired Queue.`
                    : 'No keys are active in the round-robin queue yet. Add 1 to 20 keys (e.g., Gemini 1, Gemini 2, OpenAI 1) to start simultaneous rotation.'}
                </p>
              )}
              {queueTab === 'errors' && (
                <p className="text-xs text-muted-foreground">
                  Keys shown here were automatically removed from the live round-robin queue due to expiration (401), auth denial (403), rate limit (429), timeout, or server errors. Replace the key or click Retry to test and restore it into rotation.
                </p>
              )}
            </CardHeader>

            <CardContent className="p-0">
              {queueTab === 'active' && (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Slot</TableHead>
                      <TableHead>Key Label / Provider</TableHead>
                      <TableHead>Model</TableHead>
                      <TableHead>API Key</TableHead>
                      <TableHead>Rate (1m)</TableHead>
                      <TableHead>Last Used</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow><TableCell colSpan={7} className="text-center py-8"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></TableCell></TableRow>
                    ) : !snapshot?.activeQueue.length ? (
                      <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">Active round-robin queue is empty. Add a key or move one from Standby.</TableCell></TableRow>
                    ) : snapshot.activeQueue.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell>
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-xs font-medium tabular-nums">#{item.slot}</span>
                            {item.isNextUp && (
                              <Badge className="border border-primary/30 bg-primary-soft text-[10px] text-primary-soft-foreground">
                                Next
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="font-medium">{item.displayName}</div>
                          <div className="text-xs text-muted-foreground">
                            {item.providerName} · <span className="uppercase">{item.family}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-xs max-w-[180px] truncate">{item.modelName || '-'}</TableCell>
                        <TableCell className="font-mono text-xs">{item.apiKeyMasked}</TableCell>
                        <TableCell className="text-xs tabular-nums">
                          {item.requestsInWindow}/{item.maxRequestsPerMinute}
                        </TableCell>
                        <TableCell className="text-xs">{item.lastUsedAt ? formatDate(item.lastUsedAt) : '—'}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button variant="outline" size="sm" disabled={busyId === item.id} onClick={() => handleTest(item.id)} title="Test live (auto-quarantines on error)">
                              <TestTube className="h-3 w-3" />
                            </Button>
                            <Button variant="outline" size="sm" onClick={() => openEditDialog(item)} title="Edit / Replace Key">
                              <Pencil className="h-3 w-3" />
                            </Button>
                            <Button variant="outline" size="sm" onClick={() => handleViewEvents(item.id, item.displayName)} title="Events">
                              <RotateCw className="h-3 w-3" />
                            </Button>
                            <Button variant="outline" size="sm" disabled={busyId === item.id} onClick={() => handleRemoveFromQueue(item.id)} title="Move to Standby">
                              <Pause className="h-3 w-3 text-brass-600 dark:text-brass-300" />
                            </Button>
                            <Button variant="outline" size="sm" disabled={busyId === item.id} onClick={() => handleDelete(item.id, item.displayName)} title="Delete">
                              <Trash2 className="h-3 w-3 text-oxblood-600 dark:text-oxblood-300" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}

              {queueTab === 'errors' && (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Key Label / Provider</TableHead>
                      <TableHead>Issue</TableHead>
                      <TableHead>Reason</TableHead>
                      <TableHead>API Key</TableHead>
                      <TableHead>Failures</TableHead>
                      <TableHead>Quarantined</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow><TableCell colSpan={7} className="text-center py-8"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></TableCell></TableRow>
                    ) : !snapshot?.errorQueue.length ? (
                      <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No failed or expired API keys. All active keys are healthy.</TableCell></TableRow>
                    ) : snapshot.errorQueue.map((item) => {
                      const meta = ERROR_CATEGORY_META[item.errorCategory] || ERROR_CATEGORY_META.SERVER_ERROR;
                      return (
                        <TableRow key={item.id}>
                          <TableCell>
                            <div className="font-medium">{item.displayName}</div>
                            <div className="text-xs text-muted-foreground">{item.providerName}</div>
                          </TableCell>
                          <TableCell>
                            <Badge className={meta.className}>{meta.label}</Badge>
                          </TableCell>
                          <TableCell className="text-xs max-w-[260px] truncate" title={item.errorMessage}>
                            {item.errorMessage}
                          </TableCell>
                          <TableCell className="font-mono text-xs">{item.apiKeyMasked}</TableCell>
                          <TableCell className="tabular-nums text-xs">{item.failureCount}</TableCell>
                          <TableCell className="text-xs">{item.quarantinedAt ? formatDate(item.quarantinedAt) : '-'}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              <Button variant="outline" size="sm" disabled={busyId === item.id} onClick={() => handleRetryOne(item.id)} title="Retry & Restore to Round-Robin">
                                {busyId === item.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3 text-pine-600 dark:text-pine-300" />}
                              </Button>
                              <Button variant="outline" size="sm" onClick={() => openEditDialog(item)} title="Replace / Rotate API Key">
                                <Pencil className="h-3 w-3" />
                              </Button>
                              <Button variant="outline" size="sm" onClick={() => handleViewEvents(item.id, item.displayName)} title="Events">
                                <RotateCw className="h-3 w-3" />
                              </Button>
                              <Button variant="outline" size="sm" disabled={busyId === item.id} onClick={() => handleDelete(item.id, item.displayName)} title="Delete">
                                <Trash2 className="h-3 w-3 text-oxblood-600 dark:text-oxblood-300" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}

              {queueTab === 'standby' && (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Key Label / Provider</TableHead>
                      <TableHead>Model</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>API Key</TableHead>
                      <TableHead>Last Check</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow><TableCell colSpan={6} className="text-center py-8"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></TableCell></TableRow>
                    ) : !snapshot?.standbyQueue.length ? (
                      <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No standby keys available.</TableCell></TableRow>
                    ) : snapshot.standbyQueue.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell>
                          <div className="font-medium">{item.displayName}</div>
                          <div className="text-xs text-muted-foreground">{item.providerName}</div>
                        </TableCell>
                        <TableCell className="text-xs max-w-[180px] truncate">{item.modelName || '-'}</TableCell>
                        <TableCell><Badge variant="outline">{item.status}</Badge></TableCell>
                        <TableCell className="font-mono text-xs">{item.apiKeyMasked}</TableCell>
                        <TableCell className="text-xs">{item.lastHealthCheck ? formatDate(item.lastHealthCheck) : '-'}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button variant="outline" size="sm" disabled={busyId === item.id} onClick={() => handleJoinQueue(item.id)} title="Add to Round-Robin Queue">
                              <Play className="h-3 w-3 text-pine-600 dark:text-pine-300" />
                            </Button>
                            <Button variant="outline" size="sm" disabled={busyId === item.id} onClick={() => handleTest(item.id)} title="Test">
                              <TestTube className="h-3 w-3" />
                            </Button>
                            <Button variant="outline" size="sm" onClick={() => openEditDialog(item)} title="Edit">
                              <Pencil className="h-3 w-3" />
                            </Button>
                            <Button variant="outline" size="sm" disabled={busyId === item.id} onClick={() => handleDelete(item.id, item.displayName)} title="Delete">
                              <Trash2 className="h-3 w-3 text-oxblood-600 dark:text-oxblood-300" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          {/* Active Guardrails Strip */}
          <Card className="border-l-2 border-l-pine-600 dark:border-l-pine-400">
            <CardContent className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-pine-600 dark:text-pine-300" />
                <div>
                  <p className="text-[13.5px] font-medium text-foreground">AI Guardrails Active</p>
                  <p className="text-[12px] text-muted-foreground">
                    HTTPS &amp; SSRF URL validation · AES-256-GCM key encryption · 1–20 dynamic rotation · max 10 keys/provider · 60 req/min/key limit · auto-quarantine on 401/403/429/timeout · prompt-injection &amp; secret-leak redaction.
                  </p>
                </div>
              </div>
              <Badge variant="success" className="w-fit shrink-0">
                Protected
              </Badge>
            </CardContent>
          </Card>

          {/* Popular AI Providers Directory (20 + Custom) */}
          <Card>
            <CardHeader className="space-y-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="space-y-1">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Sparkles className="h-4 w-4 text-primary" />
                    <span>Supported AI Providers ({AI_PROVIDERS_CATALOG.length} + Custom)</span>
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">
                    Click <strong>Single</strong> to add one key or <strong>Multi (1–10)</strong> to queue multiple labeled keys (e.g., Gemini 1, Gemini 2) for round-robin rotation.
                  </p>
                </div>

                <div className="relative w-full lg:w-72">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    placeholder="Search Gemini, OpenAI, NVIDIA..."
                    className="pl-9"
                  />
                </div>
              </div>

              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {AI_PROVIDER_CATEGORIES.map((category) => {
                  const active = catalogCategory === category;
                  return (
                    <button
                      key={category}
                      type="button"
                      onClick={() => setCatalogCategory(category)}
                      className={cn(
                        'whitespace-nowrap rounded-sm border px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.06em] transition-colors',
                        active
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-background text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {category === 'ALL' ? `All (${AI_PROVIDERS_CATALOG.length})` : category}
                    </button>
                  );
                })}
              </div>
            </CardHeader>

            <CardContent>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {filteredDirectoryCatalog.map((preset) => {
                  const keyCount = snapshot?.familyCounts?.[preset.providerName] || 0;
                  return (
                    <div
                      key={preset.id}
                      className="flex h-full flex-col justify-between rounded-sm border border-border bg-card p-4 transition-colors hover:border-foreground/35"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-border bg-secondary font-mono text-[11px] font-medium uppercase tracking-[0.04em] text-foreground">
                            {preset.shortCode}
                          </span>
                          {keyCount > 0 ? (
                            <Badge className="bg-primary/15 text-primary border border-primary/30">
                              <Check className="mr-1 h-3 w-3" />
                              {keyCount}/10 keys
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-[11px] font-normal">
                              {preset.category}
                            </Badge>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-sm text-foreground">{preset.displayName}</p>
                          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                            {preset.description}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 space-y-2 border-t border-border/60 pt-2.5">
                        <p className="truncate font-mono text-[11px] text-muted-foreground">
                          {preset.defaultModel}
                        </p>
                        <div className="flex gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 flex-1 text-xs"
                            disabled={keyCount >= 10}
                            onClick={() => openAddDialog(preset)}
                          >
                            Single
                          </Button>
                          <Button
                            size="sm"
                            className="h-7 flex-1 text-xs"
                            disabled={keyCount >= 10}
                            onClick={() => openBatchDialog(preset)}
                          >
                            Multi (1–10)
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}

                <div className="flex h-full flex-col justify-between rounded-sm border border-dashed border-brass/50 bg-secondary/40 p-4">
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-brass/35 bg-card text-brass">
                        <Wrench className="h-4 w-4" />
                      </span>
                      <Badge variant="outline" className="text-[11px] font-normal">
                        Custom
                      </Badge>
                    </div>
                    <div>
                      <p className="font-medium text-sm text-foreground">Other / Custom AI Provider</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Connect any private or OpenAI-compatible HTTPS API endpoint.
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex gap-1.5 border-t border-primary/20 pt-2.5">
                    <Button variant="outline" size="sm" className="h-7 flex-1 text-xs" onClick={() => openAddDialog('custom')}>
                      Single
                    </Button>
                    <Button size="sm" className="h-7 flex-1 text-xs" onClick={() => openBatchDialog('custom')}>
                      Multi (1–10)
                    </Button>
                  </div>
                </div>
              </div>

              {filteredDirectoryCatalog.length === 0 && (
                <p className="mt-3 text-center text-xs text-muted-foreground">
                  No match for &ldquo;{catalogSearch}&rdquo; — use <strong>Other / Custom AI Provider</strong> to add it manually.
                </p>
              )}
            </CardContent>
          </Card>

          {/* Single Add / Edit Provider Modal */}
          <Dialog open={showForm} onOpenChange={setShowForm}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
              <DialogHeader>
                <DialogTitle>{editId ? 'Edit / Rotate API Key' : 'Add AI Provider Key'}</DialogTitle>
                <DialogDescription>
                  {editId
                    ? 'Enter a new API key to replace an expired/failed key and automatically clear it from the error queue.'
                    : 'Choose from 20 providers or Custom. Add multiple keys for the same provider with unique labels like Gemini 1, Gemini 2.'}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-2">
                {!editId && (
                  <div className="space-y-3 rounded-sm border border-border bg-secondary/40 p-3.5">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <div className="relative flex-1">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          value={modalCatalogSearch}
                          onChange={(e) => setModalCatalogSearch(e.target.value)}
                          placeholder="Search 20 providers..."
                          className="pl-9 bg-background"
                        />
                      </div>
                      <Select value={modalCategory} onValueChange={(v) => setModalCategory(v as 'ALL' | AIProviderCategory)}>
                        <SelectTrigger className="w-full sm:w-[155px] bg-background">
                          <SelectValue placeholder="Category" />
                        </SelectTrigger>
                        <SelectContent>
                          {AI_PROVIDER_CATEGORIES.map((cat) => (
                            <SelectItem key={cat} value={cat}>
                              {cat === 'ALL' ? 'All Categories' : cat}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="grid max-h-44 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                      {filteredModalCatalog.map((preset) => {
                        const selected = selectedPresetId === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => applyPreset(preset)}
                            className={cn(
                              'flex items-center gap-2.5 rounded-sm border p-2 text-left transition-colors',
                              selected ? 'border-primary bg-primary-soft' : 'border-border bg-background hover:border-foreground/35'
                            )}
                          >
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-sm border border-border bg-secondary font-mono text-[10px] font-medium text-foreground">
                              {preset.shortCode}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-medium">{preset.displayName}</p>
                              <p className="truncate text-[10px] text-muted-foreground">{preset.defaultModel}</p>
                            </div>
                            {selected && <Check className="h-3.5 w-3.5 shrink-0 text-primary" />}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={selectCustomProvider}
                        className={cn(
                          'flex items-center gap-2.5 rounded-sm border border-dashed p-2 text-left transition-colors',
                          selectedPresetId === CUSTOM_PROVIDER_ID
                            ? 'border-primary bg-primary-soft'
                            : 'border-brass/45 bg-background hover:border-brass'
                        )}
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-sm border border-brass/35 bg-card text-brass">
                          <Wrench className="h-3.5 w-3.5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-medium">Other / Custom</p>
                          <p className="truncate text-[10px] text-muted-foreground">Any HTTPS API</p>
                        </div>
                      </button>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <Label>Unique Key ID *</Label>
                    <Input value={form.providerName} onChange={(e) => setForm((f) => ({ ...f, providerName: e.target.value }))} disabled={!!editId} placeholder="e.g. gemini-1, gemini-2" />
                  </div>
                  <div>
                    <Label>Display Label *</Label>
                    <Input value={form.displayName} onChange={(e) => setForm((f) => ({ ...f, displayName: e.target.value }))} placeholder="e.g. Gemini 1" />
                  </div>
                </div>

                <div>
                  <Label>{editId ? 'New API Key (leave blank to keep existing)' : 'API Key *'}</Label>
                  <Input value={form.apiKey} onChange={(e) => setForm((f) => ({ ...f, apiKey: e.target.value }))} type="password" placeholder={selectedPreset?.keyPlaceholder || 'Enter API key'} />
                  {selectedPreset?.keyHint && <p className="mt-1 text-xs text-muted-foreground">{selectedPreset.keyHint}</p>}
                </div>

                <div>
                  <Label>Base URL *</Label>
                  <Input value={form.baseUrl} onChange={(e) => setForm((f) => ({ ...f, baseUrl: e.target.value }))} placeholder="https://api.openai.com" />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <Label>Chat Endpoint</Label>
                    <Input value={form.chatEndpoint} onChange={(e) => setForm((f) => ({ ...f, chatEndpoint: e.target.value }))} placeholder="/v1/chat/completions" />
                  </div>
                  <div>
                    <Label>Model Name</Label>
                    <Input value={form.modelName} onChange={(e) => setForm((f) => ({ ...f, modelName: e.target.value }))} placeholder="gemini-2.5-flash" />
                  </div>
                </div>

                {selectedPreset && selectedPreset.suggestedModels.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs text-muted-foreground mr-1">Popular models:</span>
                    {selectedPreset.suggestedModels.map((model) => (
                      <button
                        key={model}
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, modelName: model }))}
                        className={cn(
                          'rounded-sm border px-2 py-0.5 font-mono text-[11px] transition-colors',
                          form.modelName === model ? 'border-primary bg-primary-soft text-primary-soft-foreground' : 'border-border bg-secondary/50 text-muted-foreground hover:text-foreground'
                        )}
                      >
                        {model}
                      </button>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <Label>Priority (1 = highest)</Label>
                    <Input value={form.priority} onChange={(e) => setForm((f) => ({ ...f, priority: Number(e.target.value) }))} type="number" min="1" max="100" />
                  </div>
                  <div>
                    <Label>Health Check (sec)</Label>
                    <Input value={form.healthCheckInterval} onChange={(e) => setForm((f) => ({ ...f, healthCheckInterval: Number(e.target.value) }))} type="number" min="60" max="3600" />
                  </div>
                </div>

                {!editId && (
                  <label className="flex cursor-pointer items-center gap-2 rounded-sm border border-border bg-secondary/40 px-3 py-2.5 text-sm">
                    <input
                      type="checkbox"
                      checked={form.joinQueue}
                      onChange={(e) => setForm((f) => ({ ...f, joinQueue: e.target.checked }))}
                      className="h-4 w-4 accent-primary"
                    />
                    <span>Immediately add to active Round-Robin Queue (max 20 active)</span>
                  </label>
                )}
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
                <Button onClick={handleSave} disabled={saving}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                  {editId ? 'Save Changes' : form.joinQueue ? 'Add to Queue' : 'Save to Standby'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Batch Multi-Key Onboarding Modal (up to 10 keys) */}
          <Dialog open={showBatch} onOpenChange={setShowBatch}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
              <DialogHeader>
                <DialogTitle>Add Multiple API Keys (1 to 10)</DialogTitle>
                <DialogDescription>
                  Queue up to 10 keys for the same provider at once with automatic labels like <strong>Gemini 1</strong>, <strong>Gemini 2</strong>, etc. Active rotation automatically scales to however many keys you provide (min 1, max 20 total).
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-2">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <Label>Provider Preset</Label>
                    <Select value={batchPresetId} onValueChange={handleBatchPresetChange}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent className="max-h-72">
                        {AI_PROVIDERS_CATALOG.map((p) => (
                          <SelectItem key={p.id} value={p.id}>{p.displayName}</SelectItem>
                        ))}
                        <SelectItem value={CUSTOM_PROVIDER_ID}>Other / Custom Provider</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Label Prefix *</Label>
                    <Input value={batchDisplayPrefix} onChange={(e) => setBatchDisplayPrefix(e.target.value)} placeholder="e.g. Gemini" />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <Label>ID Slug Prefix *</Label>
                    <Input value={batchBaseProvider} onChange={(e) => setBatchBaseProvider(e.target.value)} placeholder="e.g. gemini" />
                  </div>
                  <div>
                    <Label>Default Model</Label>
                    <Input value={batchModel} onChange={(e) => setBatchModel(e.target.value)} placeholder="e.g. gemini-2.5-flash" />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <Label>Base URL *</Label>
                    <Input value={batchBaseUrl} onChange={(e) => setBatchBaseUrl(e.target.value)} placeholder="https://..." />
                  </div>
                  <div>
                    <Label>Chat Endpoint</Label>
                    <Input value={batchChatEndpoint} onChange={(e) => setBatchChatEndpoint(e.target.value)} placeholder="/v1/chat/completions" />
                  </div>
                </div>

                {selectedBatchPreset?.keyHint && (
                  <p className="text-xs text-muted-foreground">{selectedBatchPreset.keyHint}</p>
                )}

                {/* Quick paste box */}
                <div className="space-y-2 rounded-sm border border-dashed border-border bg-secondary/40 p-3">
                  <Label className="text-xs">Quick Paste (optional — one API key per line, max 10)</Label>
                  <textarea
                    value={batchBulkText}
                    onChange={(e) => setBatchBulkText(e.target.value)}
                    rows={3}
                    placeholder={'Paste key 1\nPaste key 2\nPaste key 3'}
                    className="w-full rounded-sm border border-input bg-background px-3 py-2 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                  <Button type="button" variant="outline" size="sm" onClick={handleImportBulkKeys}>
                    Load Lines into Rows
                  </Button>
                </div>

                {/* Individual labeled rows */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>API Keys ({batchRows.length} / 10)</Label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={batchRows.length >= 10}
                      onClick={() => {
                        const existingCount = snapshot?.familyCounts?.[batchBaseProvider] || 0;
                        const prefix = batchDisplayPrefix.trim() || 'Key';
                        setBatchRows((rows) => [
                          ...rows,
                          { label: `${prefix} ${existingCount + rows.length + 1}`, apiKey: '', modelName: '' },
                        ]);
                      }}
                    >
                      <Plus className="h-3.5 w-3.5 mr-1" />
                      Add Row
                    </Button>
                  </div>

                  <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                    {batchRows.map((row, idx) => (
                      <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                        <Input
                          className="col-span-4 text-xs"
                          value={row.label}
                          onChange={(e) =>
                            setBatchRows((rows) =>
                              rows.map((r, i) => (i === idx ? { ...r, label: e.target.value } : r))
                            )
                          }
                          placeholder={`${batchDisplayPrefix || 'Key'} ${idx + 1}`}
                        />
                        <Input
                          className="col-span-7 font-mono text-xs"
                          type="password"
                          value={row.apiKey}
                          onChange={(e) =>
                            setBatchRows((rows) =>
                              rows.map((r, i) => (i === idx ? { ...r, apiKey: e.target.value } : r))
                            )
                          }
                          placeholder={selectedBatchPreset?.keyPlaceholder || `API key #${idx + 1}`}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="col-span-1 px-0"
                          disabled={batchRows.length <= 1}
                          onClick={() => setBatchRows((rows) => rows.filter((_, i) => i !== idx))}
                          title="Remove row"
                        >
                          <Trash2 className="h-3 w-3 text-oxblood-600 dark:text-oxblood-300" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>

                <label className="flex cursor-pointer items-center gap-2 rounded-sm border border-border bg-secondary/40 px-3 py-2.5 text-sm">
                  <input
                    type="checkbox"
                    checked={batchJoinQueue}
                    onChange={(e) => setBatchJoinQueue(e.target.checked)}
                    className="h-4 w-4 accent-primary"
                  />
                  <span>Auto-add keys directly into the Active Round-Robin Queue (overflow goes to Standby)</span>
                </label>
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setShowBatch(false)}>Cancel</Button>
                <Button onClick={handleBatchSave} disabled={batchSaving}>
                  {batchSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                  Save &amp; Queue Keys
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Events Modal */}
          <Dialog open={showEvents} onOpenChange={setShowEvents}>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader><DialogTitle>Events — {eventsProvider}</DialogTitle></DialogHeader>
              <div className="max-h-80 overflow-y-auto space-y-2">
                {events.length === 0 ? <p className="text-muted-foreground">No events</p> : events.map((e: any) => (
                  <div key={e.id} className="rounded-sm border border-border p-3 text-sm">
                    <div className="flex justify-between gap-2">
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
                      <TableCell><Badge className={k.status === 'READY' ? 'bg-pine-600/10 text-pine-700 dark:bg-pine-400/15 dark:text-pine-300 border border-pine-600/25 dark:border-pine-400/30' : k.status === 'FAILED' ? 'bg-oxblood-500/10 text-oxblood-600 dark:bg-oxblood-400/15 dark:text-oxblood-300 border border-oxblood-500/25 dark:border-oxblood-400/30' : 'bg-brass-500/15 text-brass-600 dark:bg-brass-400/15 dark:text-brass-300 border border-brass-500/25 dark:border-brass-400/30'}>{k.status}</Badge></TableCell>
                      <TableCell className="text-xs max-w-[200px] truncate">{k.fileName || k.sourceUrl || '-'}</TableCell>
                      <TableCell>{k._count?.chunks || 0}</TableCell>
                      <TableCell className="text-xs">{formatDate(k.createdAt)}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="outline" size="sm" onClick={() => handleDeleteKnowledge(k.id)}><Trash2 className="h-3 w-3 text-oxblood-600 dark:text-oxblood-300" /></Button>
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
        <div className="space-y-6">
          <div className="grid divide-y divide-border border-b border-foreground/15 md:grid-cols-3 md:divide-x md:divide-y-0">
            <div className="flex flex-col gap-2 px-5 py-4 first:pl-0">
              <span className="editorial-kicker text-muted-foreground">Total providers</span>
              <p className="font-display text-[36px] font-medium leading-none tabular-nums text-foreground">{analytics?.totalProviders ?? '-'}</p>
              <p className="font-mono text-[11px] text-muted-foreground">Active: {analytics?.activeProvider || 'None'}</p>
            </div>
            <div className="flex flex-col gap-2 px-5 py-4">
              <span className="editorial-kicker text-muted-foreground">Total chats</span>
              <p className="font-display text-[36px] font-medium leading-none tabular-nums text-foreground">{analytics?.totalChats ?? '-'}</p>
              <p className="font-mono text-[11px] tabular-nums text-muted-foreground">{analytics?.totalMessages ?? 0} messages</p>
            </div>
            <div className="flex flex-col gap-2 px-5 py-4">
              <span className="editorial-kicker text-muted-foreground">Knowledge sources</span>
              <p className="font-display text-[36px] font-medium leading-none tabular-nums text-foreground">{analytics?.totalKnowledge ?? '-'}</p>
              <p className="font-mono text-[11px] tabular-nums text-muted-foreground">Across {analytics?.knowledgeByType?.length || 0} types</p>
            </div>
          </div>

          <Card>
            <CardHeader className="border-b border-border py-4"><CardTitle>Provider Usage</CardTitle></CardHeader>
            <CardContent className="pt-4">
              {analytics?.providerUsage?.length ? (
                <div className="divide-y divide-border">{analytics.providerUsage.map((p) => (
                  <div key={p.providerName} className="flex items-center justify-between py-2.5 text-[13.5px]"><span>{p.providerName}</span><Badge>{p.count} sessions</Badge></div>
                ))}</div>
              ) : <p className="font-mono text-[12px] text-muted-foreground">No usage data.</p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b border-border py-4"><CardTitle>Top Questions</CardTitle></CardHeader>
            <CardContent className="pt-4">
              {analytics?.topQuestions?.length ? (
                <div className="divide-y divide-border">{analytics.topQuestions.map((q, i) => (
                  <div key={i} className="flex items-center justify-between gap-3 py-2.5 text-[13.5px]"><span className="min-w-0 truncate">{q.question}</span><Badge variant="outline" className="shrink-0 tabular-nums">{q.count} times</Badge></div>
                ))}</div>
              ) : <p className="font-mono text-[12px] text-muted-foreground">No questions yet.</p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b border-border py-4"><CardTitle>Knowledge by Type</CardTitle></CardHeader>
            <CardContent className="pt-4">
              {analytics?.knowledgeByType?.length ? (
                <div className="divide-y divide-border">{analytics.knowledgeByType.map((k) => (
                  <div key={k.type} className="flex items-center justify-between gap-3 py-2.5 text-[13.5px]"><span className="min-w-0 truncate">{k.type}</span><Badge variant="outline" className="shrink-0 tabular-nums">{k.count}</Badge></div>
                ))}</div>
              ) : <p className="font-mono text-[12px] text-muted-foreground">No knowledge sources.</p>}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
