import { useState, useEffect } from 'react';
import { Mail, Search, Filter, Loader2, Eye } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import { Card, CardContent, CardHeader } from '../../components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import toast from 'react-hot-toast';

const API_BASE = '/api/v1/communication';

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-brass-500/15 text-brass-600 dark:bg-brass-400/15 dark:text-brass-300 border border-brass-500/25 dark:border-brass-400/30',
  SENT: 'bg-pine-600/10 text-pine-700 dark:bg-pine-400/15 dark:text-pine-300 border border-pine-600/25 dark:border-pine-400/30',
  FAILED: 'bg-oxblood-500/10 text-oxblood-600 dark:bg-oxblood-400/15 dark:text-oxblood-300 border border-oxblood-500/25 dark:border-oxblood-400/30',
  RETRYING: 'bg-brass-500/15 text-brass-600 dark:bg-brass-400/15 dark:text-brass-300 border border-brass-500/25 dark:border-brass-400/30',
};

type Email = {
  id: string; userId?: string; subject: string; recipient: string;
  status: string; sentAt?: string; errorMessage?: string; createdAt: string;
  user?: { id: string; username: string };
};

type Meta = { page: number; limit: number; total: number; totalPages: number };

async function fetchApi(path: string, options?: RequestInit) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = getCsrfToken();
  if (token) headers['X-CSRF-Token'] = token;
  const res = await fetch(path, { credentials: 'include', headers, ...options });
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || 'Request failed');
  return json;
}

function getCsrfToken() { const m = document.cookie.match(/(?:^|;\s*)csrf-token=([^;]*)/); return m ? decodeURIComponent(m[1]) : undefined; }

export default function MailerPage() {
  const [emails, setEmails] = useState<Email[]>([]);
  const [meta, setMeta] = useState<Meta>({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [viewEmail, setViewEmail] = useState<Email | null>(null);
  const [showView, setShowView] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const fetchEmails = async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (search) sp.set('search', search);
      if (statusFilter !== 'ALL') sp.set('status', statusFilter);
      const json = await fetchApi(`${API_BASE}/emails?${sp}`);
      if (json.success) { setEmails(json.data); setMeta(json.meta); }
    } catch { toast.error('Failed to load email logs'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchEmails(); }, [page, limit, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => { if (search !== undefined) { setPage(1); fetchEmails(); } }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-foreground/15 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-1.5">
          <p className="editorial-kicker text-brass flex items-center gap-2">
            <span className="inline-block h-px w-5 bg-brass" aria-hidden="true" />
            <span>Communication · Dispatch</span>
          </p>
          <h1 className="font-display text-[30px] font-medium leading-[1.1] tracking-[-0.025em] text-foreground sm:text-[34px]">
            Email logs
          </h1>
          <p className="text-[13.5px] text-muted-foreground">Track email delivery status and history</p>
        </div>
        <Button variant="outline" size="sm" className="w-fit shrink-0" onClick={() => setShowFilters(!showFilters)}>
          <Filter className="h-4 w-4" /> Filters
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap gap-3 items-center">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input className="pl-9" placeholder="Search by subject or recipient..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <Select value={String(limit)} onValueChange={(v) => { setLimit(Number(v)); setPage(1); }}>
              <SelectTrigger className="w-24"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="20">20</SelectItem>
                <SelectItem value="50">50</SelectItem>
                <SelectItem value="100">100</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {showFilters && (
            <div className="flex flex-wrap gap-3 mt-3">
              <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
                <SelectTrigger className="w-40"><SelectValue placeholder="Status" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Status</SelectItem>
                  <SelectItem value="PENDING">Pending</SelectItem>
                  <SelectItem value="SENT">Sent</SelectItem>
                  <SelectItem value="FAILED">Failed</SelectItem>
                  <SelectItem value="RETRYING">Retrying</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
          ) : emails.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Mail className="h-12 w-12 mx-auto mb-3 opacity-30" />
              <p>No email logs found</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Subject</TableHead>
                  <TableHead>Recipient</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Sent At</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {emails.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell className="font-medium max-w-xs truncate">{e.subject}</TableCell>
                    <TableCell className="text-sm">{e.recipient}</TableCell>
                    <TableCell><Badge className={STATUS_COLORS[e.status] || ''}>{e.status}</Badge></TableCell>
                    <TableCell className="text-sm text-muted-foreground">{e.user?.username || '-'}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{new Date(e.createdAt).toLocaleDateString()}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{e.sentAt ? new Date(e.sentAt).toLocaleString() : '-'}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" onClick={() => { setViewEmail(e); setShowView(true); }}><Eye className="h-4 w-4" /></Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          {meta.totalPages > 1 && (
            <div className="mt-4 flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">Showing {((page - 1) * limit) + 1}-{Math.min(page * limit, meta.total)} of {meta.total}</p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
                <Button variant="outline" size="sm" disabled={page >= meta.totalPages} onClick={() => setPage(p => p + 1)}>Next</Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={showView} onOpenChange={setShowView}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Email Details</DialogTitle></DialogHeader>
          {viewEmail && (
            <div className="space-y-3 text-sm">
              <div><span className="font-medium">Subject:</span> <p className="mt-1">{viewEmail.subject}</p></div>
              <div><span className="font-medium">Recipient:</span> <p className="mt-1 break-all">{viewEmail.recipient}</p></div>
              <div><span className="font-medium">Status:</span> <Badge className={STATUS_COLORS[viewEmail.status] || ''}><span className="ml-1">{viewEmail.status}</span></Badge></div>
              {viewEmail.user && <div><span className="font-medium">User:</span> <p className="mt-1">{viewEmail.user.username}</p></div>}
              <div><span className="font-medium">Created:</span> <p className="mt-1">{new Date(viewEmail.createdAt).toLocaleString()}</p></div>
              {viewEmail.sentAt && <div><span className="font-medium">Sent At:</span> <p className="mt-1">{new Date(viewEmail.sentAt).toLocaleString()}</p></div>}
              {viewEmail.errorMessage && <div><span className="font-medium text-oxblood-600 dark:text-oxblood-300">Error:</span> <p className="mt-1 text-oxblood-600 dark:text-oxblood-300">{viewEmail.errorMessage}</p></div>}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
