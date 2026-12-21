import { useState, useEffect } from 'react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Card, CardContent } from '../../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { Loader2, Upload, Download } from 'lucide-react';
import toast from 'react-hot-toast';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

interface Resource { id: string; title: string; fileName: string; fileUrl: string; fileSize: number; fileType: string; createdAt: string; subject?: { name: string }; }

export default function ResourcesPage() {
  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [title, setTitle] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [selectedSubject, setSelectedSubject] = useState('');
  const limit = 20;

  function fetchData() {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    fetch(`${API_BASE}/resources?${params}`, { credentials: 'include' })
      .then(async (r) => { const j = await r.json(); if (r.ok) { setResources(j.data || []); setTotal(j.meta?.total || 0); } })
      .catch(() => {}).finally(() => setLoading(false));
  }

  function fetchSubjects() {
    fetch(`${API_BASE}/subjects?limit=200`, { credentials: 'include' })
      .then(async (r) => { const j = await r.json(); if (r.ok) setSubjects(j.data || []); })
      .catch(() => {});
  }

  useEffect(() => { fetchData(); fetchSubjects(); }, [page]);

  async function handleUpload() {
    if (!selectedFile || !title) { toast.error('Title and file required'); return; }
    setUploading(true);
    try {
      const fd = new FormData(); fd.append('file', selectedFile); fd.append('title', title);
      if (selectedSubject) fd.append('subjectId', selectedSubject);
      const res = await fetch(`${API_BASE}/resources`, { method: 'POST', credentials: 'include', body: fd });
      const j = await res.json(); if (!res.ok) throw new Error(j.message);
      toast.success('Uploaded'); setUploadOpen(false); setSelectedFile(null); setTitle(''); setSelectedSubject(''); fetchData();
    } catch (err: any) { toast.error(err.message); } finally { setUploading(false); }
  }

  function fmtSize(b: number) { if (b < 1024) return `${b} B`; if (b < 1048576) return `${(b / 1024).toFixed(1)} KB`; return `${(b / 1048576).toFixed(1)} MB`; }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold">Shared Resources</h1>
        <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
          <DialogTrigger asChild><Button><Upload className="mr-2 h-4 w-4" /> Share Resource</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Share Resource</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Resource title" />
              <Select value={selectedSubject} onValueChange={(v) => setSelectedSubject(v === '__NONE__' ? '' : v)}>
                <SelectTrigger><SelectValue placeholder="Subject (optional)" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__NONE__">All subjects</SelectItem>
                  {subjects.map((s: any) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <Input type="file" onChange={(e) => setSelectedFile(e.target.files?.[0] || null)} />
              <Button onClick={handleUpload} disabled={uploading} className="w-full">
                {uploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />} Share
              </Button>
            </div>
          </DialogContent>
        </Dialog>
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
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={5} className="text-center py-12"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></TableCell></TableRow>
              ) : resources.length === 0 ? (
                <TableRow><TableCell colSpan={5} className="text-center py-12 text-muted-foreground">No resources</TableCell></TableRow>
              ) : resources.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.title}</TableCell>
                  <TableCell className="text-xs">{r.subject?.name || '-'}</TableCell>
                  <TableCell className="text-xs">{r.fileType.split('/').pop()}</TableCell>
                  <TableCell>{fmtSize(r.fileSize)}</TableCell>
                  <TableCell className="text-right">
                    <Button size="icon" variant="ghost" onClick={() => window.open(`${API_BASE}/resources/${r.id}/download`, '_blank')}>
                      <Download className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {total > limit && (
        <div className="flex justify-between items-center">
          <p className="text-sm text-muted-foreground">{total} total</p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
            <Button variant="outline" size="sm" disabled={page * limit >= total} onClick={() => setPage(page + 1)}>Next</Button>
          </div>
        </div>
      )}
    </div>
  );
}
