import { useState, useEffect } from 'react';
import { Search, Bell, Eye, Trash2, CheckCheck, Filter, Loader2, Info, AlertTriangle, CheckCircle, XCircle } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import { Card, CardContent, CardHeader } from '../../components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import toast from 'react-hot-toast';

const API_BASE = '/api/v1/communication';

const TYPE_COLORS: Record<string, string> = {
  INFORMATION: 'bg-primary-soft text-primary-soft-foreground border border-primary/25',
  SUCCESS: 'bg-pine-600/10 text-pine-700 dark:bg-pine-400/15 dark:text-pine-300 border border-pine-600/25 dark:border-pine-400/30',
  WARNING: 'bg-brass-500/15 text-brass-700 dark:bg-brass-400/15 dark:text-brass-300 border border-brass-500/30 dark:border-brass-400/30',
  ERROR: 'bg-oxblood-500/10 text-oxblood-600 dark:bg-oxblood-400/15 dark:text-oxblood-300 border border-oxblood-500/25 dark:border-oxblood-400/30',
};

const STATUS_COLORS: Record<string, string> = {
  UNREAD: 'bg-primary-soft text-primary-soft-foreground border border-primary/25',
  READ: 'bg-secondary text-muted-foreground border border-border',
  ARCHIVED: 'bg-brass-500/15 text-brass-700 dark:bg-brass-400/15 dark:text-brass-300 border border-brass-500/30 dark:border-brass-400/30',
};

type Notification = {
  id: string; userId: string; title: string; message: string;
  type: string; priority: string; status: string;
  referenceType?: string; referenceId?: string; link?: string;
  readAt?: string; createdAt: string;
};

type Meta = { page: number; limit: number; total: number; totalPages: number; unreadCount: number };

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

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [meta, setMeta] = useState<Meta>({ page: 1, limit: 20, total: 0, totalPages: 0, unreadCount: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [viewNotif, setViewNotif] = useState<Notification | null>(null);
  const [showView, setShowView] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (search) sp.set('search', search);
      if (typeFilter !== 'ALL') sp.set('type', typeFilter);
      if (statusFilter !== 'ALL') sp.set('status', statusFilter);
      const json = await fetchApi(`${API_BASE}/notifications?${sp}`);
      if (json.success) { setNotifications(json.data); setMeta(json.meta); }
    } catch { toast.error('Failed to load notifications'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchNotifications(); }, [page, limit, typeFilter, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => { if (search !== undefined) { setPage(1); fetchNotifications(); } }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  const handleMarkRead = async (id: string) => {
    try {
      const json = await fetchApi(`${API_BASE}/notifications/${id}/read`, { method: 'PUT' });
      if (json.success) { toast.success('Marked as read'); fetchNotifications(); }
    } catch { toast.error('Failed to mark as read'); }
  };

  const handleMarkAllRead = async () => {
    try {
      const json = await fetchApi(`${API_BASE}/notifications/read-all`, { method: 'PUT' });
      if (json.success) { toast.success('All marked as read'); fetchNotifications(); }
    } catch { toast.error('Failed to mark all as read'); }
  };

  const handleDelete = async (id: string) => {
    try {
      const json = await fetchApi(`${API_BASE}/notifications/${id}`, { method: 'DELETE' });
      if (json.success) { toast.success('Notification deleted'); fetchNotifications(); }
    } catch { toast.error('Failed to delete'); }
  };

  const openView = (n: Notification) => { setViewNotif(n); setShowView(true); handleMarkRead(n.id); };

  const typeIcon = (t: string) => {
    switch (t) {
      case 'SUCCESS': return <CheckCircle className="h-4 w-4 text-pine-600 dark:text-pine-400" />;
      case 'WARNING': return <AlertTriangle className="h-4 w-4 text-brass-600 dark:text-brass-300" />;
      case 'ERROR': return <XCircle className="h-4 w-4 text-oxblood-600 dark:text-oxblood-300" />;
      default: return <Info className="h-4 w-4 text-primary" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-foreground/15 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-1.5">
          <p className="editorial-kicker text-brass flex items-center gap-2">
            <span className="inline-block h-px w-5 bg-brass" aria-hidden="true" />
            <span>Communication · Inbox</span>
          </p>
          <h1 className="font-display text-[30px] font-medium leading-[1.1] tracking-[-0.025em] text-foreground sm:text-[34px]">
            Notification center
          </h1>
          <p className="font-mono text-[11.5px] tabular-nums text-muted-foreground">
            {meta.unreadCount > 0 ? <span className="font-medium text-primary">{meta.unreadCount} unread</span> : 'No unread notifications'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowFilters(!showFilters)}><Filter className="h-4 w-4" /> Filters</Button>
          <Button variant="outline" size="sm" onClick={handleMarkAllRead} disabled={meta.unreadCount === 0}><CheckCheck className="h-4 w-4" /> Mark All Read</Button>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap gap-3 items-center">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input className="pl-9" placeholder="Search notifications..." value={search} onChange={(e) => setSearch(e.target.value)} />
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
              <Select value={typeFilter} onValueChange={(v) => { setTypeFilter(v); setPage(1); }}>
                <SelectTrigger className="w-40"><SelectValue placeholder="Type" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Types</SelectItem>
                  <SelectItem value="INFORMATION">Information</SelectItem>
                  <SelectItem value="SUCCESS">Success</SelectItem>
                  <SelectItem value="WARNING">Warning</SelectItem>
                  <SelectItem value="ERROR">Error</SelectItem>
                </SelectContent>
              </Select>
              <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
                <SelectTrigger className="w-40"><SelectValue placeholder="Status" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Status</SelectItem>
                  <SelectItem value="UNREAD">Unread</SelectItem>
                  <SelectItem value="READ">Read</SelectItem>
                  <SelectItem value="ARCHIVED">Archived</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
          ) : notifications.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Bell className="h-12 w-12 mx-auto mb-3 opacity-30" />
              <p>No notifications found</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10"></TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Received</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {notifications.map((n) => (
                  <TableRow key={n.id} className={n.status === 'UNREAD' ? 'bg-primary/5' : ''}>
                    <TableCell>{typeIcon(n.type)}</TableCell>
                    <TableCell className="max-w-xs">
                      <p className="font-medium truncate">{n.title}</p>
                      <p className="text-xs text-muted-foreground truncate">{n.message}</p>
                    </TableCell>
                    <TableCell><Badge className={TYPE_COLORS[n.type] || ''}>{n.type}</Badge></TableCell>
                    <TableCell><Badge className={STATUS_COLORS[n.status] || ''}>{n.status}</Badge></TableCell>
                    <TableCell className="text-sm text-muted-foreground">{new Date(n.createdAt).toLocaleDateString()}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => openView(n)}><Eye className="h-4 w-4" /></Button>
                        {n.status === 'UNREAD' && <Button variant="ghost" size="sm" onClick={() => handleMarkRead(n.id)}><CheckCheck className="h-4 w-4" /></Button>}
                        <Button variant="ghost" size="sm" onClick={() => handleDelete(n.id)}><Trash2 className="h-4 w-4 text-oxblood-600 dark:text-oxblood-300" /></Button>
                      </div>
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
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle className="flex items-center gap-2">{viewNotif && typeIcon(viewNotif.type)} {viewNotif?.title}</DialogTitle></DialogHeader>
          {viewNotif && (
            <div className="space-y-4">
              <div className="flex gap-2">
                <Badge className={TYPE_COLORS[viewNotif.type] || ''}>{viewNotif.type}</Badge>
                <Badge className={STATUS_COLORS[viewNotif.status] || ''}>{viewNotif.status}</Badge>
                <Badge variant="outline">{viewNotif.priority}</Badge>
              </div>
              <p className="text-sm whitespace-pre-wrap">{viewNotif.message}</p>
              <div className="text-xs text-muted-foreground space-y-1">
                <p>Received: {new Date(viewNotif.createdAt).toLocaleString()}</p>
                {viewNotif.readAt && <p>Read: {new Date(viewNotif.readAt).toLocaleString()}</p>}
                {viewNotif.referenceType && <p>Reference: {viewNotif.referenceType} {viewNotif.referenceId && `(${viewNotif.referenceId.slice(0, 8)}...)`}</p>}
                {viewNotif.link && <p className="break-all">Link: <a href={viewNotif.link} className="text-primary underline" target="_blank" rel="noopener">{viewNotif.link}</a></p>}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
