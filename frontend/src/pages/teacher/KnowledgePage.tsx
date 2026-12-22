import { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Badge } from '../../components/ui/badge';
import { Card, CardContent } from '../../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../../components/ui/dialog';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '../../components/ui/table';
import { Upload, Loader2, Globe, Trash2, CheckCircle, Clock, AlertCircle, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { formatDate } from '../../lib/utils';
import { DashboardHero } from '@/components/dashboard/DashboardPrimitives';

const API_BASE = '/api/v1/ai';

function getCsrfToken() {
  const match = document.cookie.match(/(?:^|;\s*)csrf-token=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : undefined;
}

async function fetchApi(path: string, options?: RequestInit) {
  const headers: Record<string, string> = {};
  const token = getCsrfToken();
  if (token) headers['X-CSRF-Token'] = token;
  const res = await fetch(`${API_BASE}${path}`, { credentials: 'include', headers, ...options });
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || 'Request failed');
  return json;
}

interface KnowledgeItem {
  id: string; title: string; type: string; status: string;
  fileName: string; fileSize: number; fileType: string; sourceUrl: string;
  createdAt: string; _count: { chunks: number };
}

const statusIcons: Record<string, React.ReactNode> = {
  PENDING: <Clock className="h-3.5 w-3.5 text-brass-600 dark:text-brass-300" />,
  PROCESSING: <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />,
  READY: <CheckCircle className="h-3.5 w-3.5 text-pine-600 dark:text-pine-300" />,
  FAILED: <AlertCircle className="h-3.5 w-3.5 text-oxblood-600 dark:text-oxblood-300" />,
};

export default function KnowledgePage() {
  const [items, setItems] = useState<KnowledgeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [ingestingUrl, setIngestingUrl] = useState(false);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [showUrlForm, setShowUrlForm] = useState(false);
  const [url, setUrl] = useState('');
  const [urlTitle, setUrlTitle] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (search) params.set('search', search);
      const json = await fetchApi(`/knowledge?${params}`);
      setItems(json.data || []);
      if (json.meta) setMeta(json.meta);
    } catch { toast.error('Failed to load knowledge'); } finally { setLoading(false); }
  }, [page, search]);

  useEffect(() => { fetchItems(); }, [fetchItems]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'text/plain', 'text/markdown', 'text/csv'];
    if (!validTypes.includes(file.type)) {
      toast.error('Unsupported file type. Use PDF, DOC, DOCX, PPT, PPTX, TXT, or Markdown.');
      return;
    }

    const maxSize = 50 * 1024 * 1024;
    if (file.size > maxSize) {
      toast.error('File too large. Maximum 50MB.');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('title', file.name.replace(/\.[^/.]+$/, ''));

      const headers: Record<string, string> = {};
      const token = getCsrfToken();
      if (token) headers['X-CSRF-Token'] = token;

      const res = await fetch(`${API_BASE}/knowledge/upload`, {
        method: 'POST',
        credentials: 'include',
        headers,
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Upload failed');
      toast.success('Knowledge uploaded');
      fetchItems();
    } catch (e: any) { toast.error(e.message); } finally { setUploading(false); if (fileRef.current) fileRef.current.value = ''; }
  };

  const handleWebsiteIngest = async () => {
    if (!url) { toast.error('URL is required'); return; }
    setIngestingUrl(true);
    try {
      await fetchApi('/knowledge/website', {
        method: 'POST',
        body: JSON.stringify({ url, title: urlTitle || url }),
      });
      toast.success('Website ingestion started');
      setShowUrlForm(false); setUrl(''); setUrlTitle('');
      fetchItems();
    } catch (e: any) { toast.error(e.message); } finally { setIngestingUrl(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this knowledge source?')) return;
    try { await fetchApi(`/knowledge/${id}`, { method: 'DELETE' }); toast.success('Deleted'); fetchItems(); } catch (e: any) { toast.error(e.message); }
  };

  return (
    <div className="space-y-6">
      <DashboardHero
        eyebrow="Reference corpus"
        title="Knowledge Base"
        description="Index course documents and institutional URLs for grounded assistant responses."
        action={
          <div className="flex flex-wrap gap-2">
            <input type="file" ref={fileRef} onChange={handleFileUpload} className="hidden" accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.md,.csv" />
            <Button size="sm" variant="outline" onClick={() => fileRef.current?.click()} disabled={uploading}>
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4 text-brass" />}
              Upload Document
            </Button>
            <Button size="sm" onClick={() => setShowUrlForm(true)}>
              <Globe className="h-4 w-4" />
              Ingest Website
            </Button>
          </div>
        }
      />

      <div className="relative w-full sm:max-w-xs">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Search knowledge..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} className="pl-9" />
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Chunks</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={7} className="py-10 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin text-muted-foreground" /></TableCell></TableRow>
              ) : items.length === 0 ? (
                <TableRow><TableCell colSpan={7} className="py-10 text-center font-mono text-xs text-muted-foreground">No knowledge sources. Upload a document or ingest a website.</TableCell></TableRow>
              ) : items.map(item => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium text-foreground">{item.title}</TableCell>
                  <TableCell><Badge variant="outline">{item.type}</Badge></TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.06em]">
                      {statusIcons[item.status]}
                      <span>{item.status}</span>
                    </div>
                  </TableCell>
                  <TableCell className="max-w-[200px] truncate font-mono text-[11.5px] text-muted-foreground">{item.fileName || item.sourceUrl || '-'}</TableCell>
                  <TableCell className="font-mono text-[12px] tabular-nums">{item._count?.chunks || 0}</TableCell>
                  <TableCell className="font-mono text-[12px] text-muted-foreground tabular-nums">{formatDate(item.createdAt)}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="sm" aria-label="Delete knowledge source" title="Delete" onClick={() => handleDelete(item.id)}>
                      <Trash2 className="h-3.5 w-3.5 text-oxblood-600 dark:text-oxblood-300" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {meta.totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-center gap-3 border-t border-border pt-3">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
          <span className="font-mono text-[11.5px] text-muted-foreground tabular-nums">Page {page} of {meta.totalPages}</span>
          <Button variant="outline" size="sm" disabled={page >= meta.totalPages} onClick={() => setPage(p => p + 1)}>Next</Button>
        </div>
      )}

      <Dialog open={showUrlForm} onOpenChange={setShowUrlForm}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Ingest Website</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5"><Label htmlFor="kb-url">Website URL *</Label><Input id="kb-url" value={url} onChange={e => setUrl(e.target.value)} placeholder="https://kessc.edu.in/..." /></div>
            <div className="space-y-1.5"><Label htmlFor="kb-title">Title (optional)</Label><Input id="kb-title" value={urlTitle} onChange={e => setUrlTitle(e.target.value)} placeholder="KES Shroff College Info" /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowUrlForm(false)}>Cancel</Button>
            <Button onClick={handleWebsiteIngest} disabled={ingestingUrl}>{ingestingUrl ? <Loader2 className="h-4 w-4 animate-spin" /> : null}Ingest</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
