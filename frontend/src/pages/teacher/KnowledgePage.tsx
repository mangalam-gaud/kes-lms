import { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import { Card, CardContent } from '../../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '../../components/ui/table';
import { Upload, Loader2, Globe, Trash2, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { formatDate } from '../../lib/utils';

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
  PENDING: <Clock className="h-4 w-4 text-brass-600 dark:text-brass-300" />,
  PROCESSING: <Loader2 className="h-4 w-4 text-harbour-600 dark:text-harbour-300 animate-spin" />,
  READY: <CheckCircle className="h-4 w-4 text-pine-600 dark:text-pine-400" />,
  FAILED: <AlertCircle className="h-4 w-4 text-oxblood-600 dark:text-oxblood-300" />,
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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-bold sm:text-2xl">Knowledge Base</h1>
        <div className="flex flex-wrap gap-2">
          <input type="file" ref={fileRef} onChange={handleFileUpload} className="hidden" accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.md,.csv" />
          <Button size="sm" variant="outline" onClick={() => fileRef.current?.click()} disabled={uploading}>{uploading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Upload className="h-4 w-4 mr-2" />}Upload Document</Button>
          <Button size="sm" onClick={() => setShowUrlForm(true)}><Globe className="h-4 w-4 mr-2" />Ingest Website</Button>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <Input placeholder="Search knowledge..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} className="w-full sm:max-w-xs" />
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
                <TableRow><TableCell colSpan={7} className="text-center py-8"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></TableCell></TableRow>
              ) : items.length === 0 ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No knowledge sources. Upload a document or ingest a website.</TableCell></TableRow>
              ) : items.map(item => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.title}</TableCell>
                  <TableCell><Badge variant="outline">{item.type}</Badge></TableCell>
                  <TableCell><div className="flex items-center gap-2">{statusIcons[item.status]}<span className="text-sm">{item.status}</span></div></TableCell>
                  <TableCell className="text-xs max-w-[200px] truncate">{item.fileName || item.sourceUrl || '-'}</TableCell>
                  <TableCell>{item._count?.chunks || 0}</TableCell>
                  <TableCell className="text-xs">{formatDate(item.createdAt)}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="sm" onClick={() => handleDelete(item.id)}><Trash2 className="h-3 w-3 text-oxblood-600 dark:text-oxblood-300" /></Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {meta.totalPages > 1 && (
        <div className="flex flex-wrap justify-center items-center gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
          <span className="py-2 text-sm">Page {page} of {meta.totalPages}</span>
          <Button variant="outline" size="sm" disabled={page >= meta.totalPages} onClick={() => setPage(p => p + 1)}>Next</Button>
        </div>
      )}

      <Dialog open={showUrlForm} onOpenChange={setShowUrlForm}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Ingest Website</DialogTitle></DialogHeader>
          <div className="space-y-4 py-4">
            <div><label className="text-sm font-medium">Website URL *</label><Input value={url} onChange={e => setUrl(e.target.value)} placeholder="https://kessc.edu.in/..." /></div>
            <div><label className="text-sm font-medium">Title (optional)</label><Input value={urlTitle} onChange={e => setUrlTitle(e.target.value)} placeholder="KES Shroff College Info" /></div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowUrlForm(false)}>Cancel</Button>
            <Button onClick={handleWebsiteIngest} disabled={ingestingUrl}>{ingestingUrl ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}Ingest</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
