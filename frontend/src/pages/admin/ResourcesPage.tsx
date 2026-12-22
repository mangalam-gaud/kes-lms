import { useState, useEffect } from 'react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Card, CardContent } from '../../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { Loader2, Upload, Download, Trash2, Image, Film, FileText, FileSpreadsheet, Folder } from 'lucide-react';
import toast from 'react-hot-toast';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

interface Resource {
  id: string; title: string; fileName: string; fileUrl: string; fileSize: number; fileType: string;
  createdAt: string;
  subject?: { id: string; name: string; code: string };
  teacher?: { id: string; firstName: string; lastName: string };
}

interface Subject {
  id: string; name: string; code: string;
}

export default function ResourcesPage() {
  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedSubject, setSelectedSubject] = useState('');

  const limit = 20;

  function fetchResources() {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (search) params.set('search', search);
    if (selectedSubject) params.set('subjectId', selectedSubject);
    fetch(`${API_BASE}/resources?${params}`, { credentials: 'include' })
      .then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.message); setResources(j.data || []); setTotal(j.meta?.total || 0); })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }

  function fetchSubjects() {
    fetch(`${API_BASE}/subjects?limit=200`, { credentials: 'include' })
      .then(async (r) => { const j = await r.json(); if (r.ok) setSubjects(j.data || []); })
      .catch(() => {});
  }

  useEffect(() => { fetchResources(); }, [page, search, selectedSubject]);
  useEffect(() => { fetchSubjects(); }, []);

  async function handleUpload() {
    if (!selectedFile || !title) { toast.error('Title and file are required'); return; }
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('title', title);
      if (subjectId) formData.append('subjectId', subjectId);
      const res = await fetch(`${API_BASE}/resources`, { method: 'POST', credentials: 'include', body: formData });
      const j = await res.json();
      if (!res.ok) throw new Error(j.message);
      toast.success('Resource uploaded');
      setUploadOpen(false);
      setSelectedFile(null);
      setTitle('');
      setSubjectId('');
      fetchResources();
    } catch (err: any) { toast.error(err.message); }
    finally { setUploading(false); }
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this resource?')) return;
    try {
      const res = await fetch(`${API_BASE}/resources/${id}`, { method: 'DELETE', credentials: 'include' });
      if (!res.ok) { const j = await res.json(); throw new Error(j.message); }
      toast.success('Resource deleted');
      fetchResources();
    } catch (err: any) { toast.error(err.message); }
  }

  function formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function getFileIcon(type: string) {
    if (type.startsWith('image/')) return <Image className="h-4 w-4 shrink-0 text-brass" />;
    if (type.startsWith('video/')) return <Film className="h-4 w-4 shrink-0 text-primary" />;
    if (type.includes('pdf') || type.includes('word') || type.includes('document')) return <FileText className="h-4 w-4 shrink-0 text-oxblood-600 dark:text-oxblood-300" />;
    if (type.includes('sheet') || type.includes('excel')) return <FileSpreadsheet className="h-4 w-4 shrink-0 text-pine-600 dark:text-pine-300" />;
    return <Folder className="h-4 w-4 shrink-0 text-muted-foreground" />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-foreground/15 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="editorial-kicker text-brass flex items-center gap-2">
            <span className="inline-block h-px w-5 bg-brass" aria-hidden="true" />
            <span>Media library · Syllabus</span>
          </p>
          <h1 className="font-display text-[30px] font-medium leading-[1.1] tracking-[-0.025em] text-foreground sm:text-[34px]">
            Resources
          </h1>
        </div>
        <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
          <DialogTrigger asChild>
            <Button className="w-fit"><Upload className="h-4 w-4" /> Upload Resource</Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader><DialogTitle>Upload Resource</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">Title</label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Resource title" />
              </div>
              <div>
                <label className="text-sm font-medium">Subject (optional)</label>
                <Select value={subjectId} onValueChange={(v) => setSubjectId(v === '__NONE__' ? '' : v)}>
                  <SelectTrigger><SelectValue placeholder="All subjects" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__NONE__">All subjects</SelectItem>
                    {subjects.map((s) => (
                      <SelectItem key={s.id} value={s.id}>{s.name} ({s.code})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium">File</label>
                <Input type="file" onChange={(e) => setSelectedFile(e.target.files?.[0] || null)} />
              </div>
              <Button onClick={handleUpload} disabled={uploading} className="w-full">
                {uploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                Upload
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Input placeholder="Search resources..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="sm:max-w-sm" />
        <Select value={selectedSubject} onValueChange={(v) => { setSelectedSubject(v === '__NONE__' ? '' : v); setPage(1); }}>
          <SelectTrigger className="w-full sm:w-[200px]"><SelectValue placeholder="All subjects" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="__NONE__">All subjects</SelectItem>
            {subjects.map((s) => (
              <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Subject</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Size</TableHead>
                <TableHead>Uploaded By</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={7} className="text-center py-12"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></TableCell></TableRow>
              ) : resources.length === 0 ? (
                <TableRow><TableCell colSpan={7} className="text-center py-12 text-muted-foreground">No resources found</TableCell></TableRow>
              ) : resources.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">
                    <span className="inline-flex items-center gap-2">{getFileIcon(r.fileType)}<span>{r.title}</span></span>
                  </TableCell>
                  <TableCell><span className="text-xs">{r.subject?.name || '-'}</span></TableCell>
                  <TableCell className="text-xs">{r.fileType.split('/').pop()}</TableCell>
                  <TableCell>{formatSize(r.fileSize)}</TableCell>
                  <TableCell className="text-xs">{r.teacher ? `${r.teacher.firstName} ${r.teacher.lastName}` : '-'}</TableCell>
                  <TableCell className="text-xs">{new Date(r.createdAt).toLocaleDateString()}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button size="icon" variant="ghost" onClick={() => window.open(`${API_BASE}/resources/${r.id}/download`, '_blank')} title="Download">
                        <Download className="h-4 w-4" />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={() => handleDelete(r.id)} title="Delete">
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {total > limit && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground">{total} total resources</p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
            <Button variant="outline" size="sm" disabled={page * limit >= total} onClick={() => setPage(page + 1)}>Next</Button>
          </div>
        </div>
      )}
    </div>
  );
}
