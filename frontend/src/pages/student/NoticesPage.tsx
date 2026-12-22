import { useState, useEffect } from 'react';
import { Megaphone, Bell, Search, Loader2, Settings, CheckCheck, Info, AlertTriangle, CheckCircle, XCircle } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Switch } from '../../components/ui/switch';
import toast from 'react-hot-toast';

const API_BASE = '/api/v1/communication';

const CATEGORY_COLORS: Record<string, string> = {
  GENERAL: 'bg-secondary text-muted-foreground border-border',
  ACADEMIC: 'bg-primary-soft text-primary-soft-foreground border-primary/25',
  EXAMINATION: 'bg-pine-600/10 text-pine-700 dark:bg-pine-400/15 dark:text-pine-300 border-pine-600/25 dark:border-pine-400/30',
  ASSIGNMENT: 'bg-brass-500/12 text-brass-700 dark:bg-brass-400/15 dark:text-brass-300 border-brass-500/30 dark:border-brass-400/30',
  ATTENDANCE: 'bg-pine-600/10 text-pine-700 dark:bg-pine-400/15 dark:text-pine-300 border-pine-600/25 dark:border-pine-400/30',
  EVENT: 'bg-oxblood-500/10 text-oxblood-600 dark:bg-oxblood-400/15 dark:text-oxblood-300 border-oxblood-500/25 dark:border-oxblood-400/30',
  PLACEMENT: 'bg-pine-600/10 text-pine-700 dark:bg-pine-400/15 dark:text-pine-300 border-pine-600/25 dark:border-pine-400/30',
  SYSTEM: 'bg-secondary text-muted-foreground border-border',
  EMERGENCY: 'bg-oxblood-500/10 text-oxblood-600 dark:bg-oxblood-400/15 dark:text-oxblood-300 border-oxblood-500/25 dark:border-oxblood-400/30',
};

const PRIORITY_COLORS: Record<string, string> = {
  LOW: 'bg-secondary text-muted-foreground border-border',
  NORMAL: 'bg-primary-soft text-primary-soft-foreground border-primary/25',
  HIGH: 'bg-brass-500/12 text-brass-700 dark:bg-brass-400/15 dark:text-brass-300 border-brass-500/30 dark:border-brass-400/30',
  URGENT: 'bg-oxblood-500/10 text-oxblood-600 dark:bg-oxblood-400/15 dark:text-oxblood-300 border-oxblood-500/25 dark:border-oxblood-400/30',
};

const NOTIF_TYPE_COLORS: Record<string, string> = {
  INFORMATION: 'bg-primary-soft text-primary-soft-foreground border-primary/25',
  SUCCESS: 'bg-pine-600/10 text-pine-700 dark:bg-pine-400/15 dark:text-pine-300 border-pine-600/25 dark:border-pine-400/30',
  WARNING: 'bg-brass-500/12 text-brass-700 dark:bg-brass-400/15 dark:text-brass-300 border-brass-500/30 dark:border-brass-400/30',
  ERROR: 'bg-oxblood-500/10 text-oxblood-600 dark:bg-oxblood-400/15 dark:text-oxblood-300 border-oxblood-500/25 dark:border-oxblood-400/30',
};

type Notice = {
  id: string; title: string; description: string; category: string;
  priority: string; status: string; targetAudience: string;
  postedBy?: { id: string; username: string };
  publishAt?: string; expiresAt?: string; createdAt: string;
};

type Notification = {
  id: string; title: string; message: string; type: string;
  priority: string; status: string; link?: string; createdAt: string;
};

async function fetchApi(path: string, options?: RequestInit) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = getCsrfToken();
  if (token) headers['X-CSRF-Token'] = token;
  const res = await fetch(path, { credentials: 'include', headers, ...options });
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || 'Request failed');
  return json;
}

function getCsrfToken() {
  const m = document.cookie.match(/(?:^|;\s*)csrf-token=([^;]*)/);
  return m ? decodeURIComponent(m[1]) : undefined;
}

export default function NoticesPage() {
  const [activeTab, setActiveTab] = useState<'notices' | 'notifications' | 'preferences'>('notices');
  const [notices, setNotices] = useState<Notice[]>([]);
  const [notifs, setNotifs] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [notifTotalPages, setNotifTotalPages] = useState(1);
  const [viewNotice, setViewNotice] = useState<Notice | null>(null);
  const [showView, setShowView] = useState(false);
  const [prefs, setPrefs] = useState({
    emailNotifications: true, pushNotifications: true,
    assignmentAlerts: true, examAlerts: true,
    attendanceAlerts: true, generalAnnouncements: true,
  });

  const fetchNotices = async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams();
      if (search) sp.set('search', search);
      if (categoryFilter !== 'ALL') sp.set('category', categoryFilter);
      const json = await fetchApi(`${API_BASE}/notices/active?${sp}`);
      if (json.success) setNotices(json.data);
    } catch { toast.error('Failed to load notices'); }
    finally { setLoading(false); }
  };

  const fetchNotifications = async () => {
    try {
      const sp = new URLSearchParams({ page: String(page), limit: '20' });
      const json = await fetchApi(`${API_BASE}/notifications?${sp}`);
      if (json.success) { setNotifs(json.data); if (json.meta?.unreadCount !== undefined) setUnreadCount(json.meta.unreadCount); if (json.meta?.totalPages) setNotifTotalPages(json.meta.totalPages); }
    } catch { toast.error('Failed to load notifications'); }
  };

  const fetchPreferences = async () => {
    try {
      const json = await fetchApi(`${API_BASE}/preferences`);
      if (json.success) {
        setPrefs({
          emailNotifications: json.data.emailNotifications,
          pushNotifications: json.data.pushNotifications,
          assignmentAlerts: json.data.assignmentAlerts,
          examAlerts: json.data.examAlerts,
          attendanceAlerts: json.data.attendanceAlerts,
          generalAnnouncements: json.data.generalAnnouncements,
        });
      }
    } catch { toast.error('Failed to load preferences'); }
  };

  useEffect(() => {
    if (activeTab === 'notices') fetchNotices();
    else if (activeTab === 'notifications') fetchNotifications();
    else if (activeTab === 'preferences') fetchPreferences();
  }, [activeTab, page]);

  useEffect(() => {
    if (activeTab === 'notices') { const t = setTimeout(() => fetchNotices(), 400); return () => clearTimeout(t); }
  }, [search, categoryFilter]);

  const handleMarkRead = async (id: string) => {
    try {
      const json = await fetchApi(`${API_BASE}/notifications/${id}/read`, { method: 'PUT' });
      if (json.success) fetchNotifications();
    } catch { toast.error('Failed to mark as read'); }
  };

  const handleMarkAllRead = async () => {
    try {
      const json = await fetchApi(`${API_BASE}/notifications/read-all`, { method: 'PUT' });
      if (json.success) { toast.success('All marked read'); fetchNotifications(); }
    } catch { toast.error('Failed to mark all as read'); }
  };

  const handlePrefToggle = async (key: string, value: boolean) => {
    setPrefs((prev) => ({ ...prev, [key]: value }));
    try {
      await fetchApi(`${API_BASE}/preferences`, { method: 'PUT', body: JSON.stringify({ [key]: value }) });
    } catch { toast.error('Failed to update preference'); }
  };

  const notifIcon = (type: string) => {
    switch (type) {
      case 'SUCCESS': return <CheckCircle className="h-4 w-4 text-pine-600 dark:text-pine-300" />;
      case 'WARNING': return <AlertTriangle className="h-4 w-4 text-brass-600 dark:text-brass-300" />;
      case 'ERROR': return <XCircle className="h-4 w-4 text-oxblood-600 dark:text-oxblood-300" />;
      default: return <Info className="h-4 w-4 text-primary" />;
    }
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col gap-4 border-b border-foreground/15 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="editorial-kicker flex items-center gap-2 text-brass">
            <span className="inline-block h-px w-5 bg-brass" aria-hidden="true" />
            <span>College circulars</span>
          </p>
          <h1 className="flex flex-wrap items-center gap-2.5 font-display text-[30px] font-medium leading-[1.08] tracking-[-0.025em] text-foreground sm:text-[34px]">
            {activeTab === 'notices' && 'Notice Board'}
            {activeTab === 'notifications' && (
              <>
                Notifications
                {unreadCount > 0 && <Badge variant="default">{unreadCount} unread</Badge>}
              </>
            )}
            {activeTab === 'preferences' && 'Notification Preferences'}
          </h1>
          <p className="text-[13.5px] text-muted-foreground">
            Department bulletins, academic alerts, and personal delivery settings.
          </p>
        </div>

        <div className="flex w-fit shrink-0 divide-x divide-border overflow-x-auto rounded-sm border border-border bg-secondary/40">
          {[
            { id: 'notices' as const, label: 'Notices', icon: Megaphone },
            { id: 'notifications' as const, label: 'Notifications', icon: Bell, count: unreadCount },
            { id: 'preferences' as const, label: 'Preferences', icon: Settings },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap px-3.5 py-2 text-[12.5px] font-medium transition-colors ${
                  active
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
                {item.count ? (
                  <span className={`ml-0.5 rounded-sm px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${active ? 'bg-primary-foreground/20 text-primary-foreground' : 'bg-primary text-primary-foreground'}`}>
                    {item.count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {activeTab === 'notices' && (
        <Card>
          <CardHeader className="border-b border-border pb-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative w-full sm:min-w-[200px] sm:flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input className="pl-9" placeholder="Search notices…" value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
              <Select value={categoryFilter} onValueChange={(v) => { setCategoryFilter(v); }}>
                <SelectTrigger className="w-full sm:w-48"><SelectValue placeholder="Category" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Categories</SelectItem>
                  {Object.entries(CATEGORY_COLORS).map(([k]) => <SelectItem key={k} value={k}>{k.charAt(0) + k.slice(1).toLowerCase()}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent className="p-0 sm:p-0">
            {loading ? (
              <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-brass" /></div>
            ) : notices.length === 0 ? (
              <div className="py-14 text-center text-muted-foreground">
                <Megaphone className="mx-auto mb-3 h-7 w-7 opacity-40" />
                <p className="font-mono text-[12px]">No active notices available.</p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {notices.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    className="w-full px-5 py-4 text-left transition-colors hover:bg-secondary/55 sm:px-6"
                    onClick={() => { setViewNotice(n); setShowView(true); }}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate font-display text-[18px] font-medium text-foreground">{n.title}</h3>
                        <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-muted-foreground">{n.description}</p>
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          <Badge className={CATEGORY_COLORS[n.category] || ''}>{n.category}</Badge>
                          <Badge className={PRIORITY_COLORS[n.priority] || ''}>{n.priority}</Badge>
                        </div>
                      </div>
                      <div className="shrink-0 text-right font-mono text-[11px] text-muted-foreground tabular-nums">
                        {n.publishAt && <p>{new Date(n.publishAt).toLocaleDateString()}</p>}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {activeTab === 'notifications' && (
        <Card>
          <CardHeader className="border-b border-border pb-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="editorial-kicker text-muted-foreground tabular-nums">{unreadCount} unread</p>
              <Button variant="outline" size="sm" onClick={handleMarkAllRead} disabled={unreadCount === 0}>
                <CheckCheck className="h-3.5 w-3.5" />
                <span>Mark all read</span>
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0 sm:p-0">
            {notifs.length === 0 ? (
              <div className="py-14 text-center text-muted-foreground">
                <Bell className="mx-auto mb-3 h-7 w-7 opacity-40" />
                <p className="font-mono text-[12px]">No notifications recorded.</p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {notifs.map((n) => (
                  <div
                    key={n.id}
                    className={`flex cursor-pointer items-start gap-3.5 px-5 py-4 transition-colors hover:bg-secondary/55 sm:px-6 ${
                      n.status === 'UNREAD' ? 'border-l-2 border-l-brass bg-primary-soft/35' : ''
                    }`}
                    onClick={() => { if (n.status === 'UNREAD') handleMarkRead(n.id); }}
                  >
                    <div className="mt-0.5 shrink-0">{notifIcon(n.type)}</div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <p className={`text-[13.5px] ${n.status === 'UNREAD' ? 'font-semibold text-foreground' : 'text-foreground'}`}>{n.title}</p>
                        <span className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">{new Date(n.createdAt).toLocaleDateString()}</span>
                      </div>
                      <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted-foreground">{n.message}</p>
                      <div className="mt-2">
                        <Badge className={NOTIF_TYPE_COLORS[n.type] || ''} variant="outline">{n.type}</Badge>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="flex items-center justify-center gap-2 border-t border-border px-5 py-3.5">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
              <span className="px-2 font-mono text-[11px] text-muted-foreground tabular-nums">{page} / {notifTotalPages}</span>
              <Button variant="outline" size="sm" disabled={page >= notifTotalPages} onClick={() => setPage(p => p + 1)}>Next</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === 'preferences' && (
        <Card>
          <CardHeader className="border-b border-border pb-4">
            <CardTitle>Notification Preferences</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border p-0 sm:p-0">
            {[
              { key: 'emailNotifications', label: 'Email Notifications', desc: 'Receive announcements and academic updates via email' },
              { key: 'pushNotifications', label: 'Push Notifications', desc: 'Receive browser alerts on this device' },
              { key: 'assignmentAlerts', label: 'Assignment Alerts', desc: 'Stay notified about new coursework and due dates' },
              { key: 'examAlerts', label: 'Exam Alerts', desc: 'Receive examination schedules and evaluated results' },
              { key: 'attendanceAlerts', label: 'Attendance Alerts', desc: 'Monitor attendance updates and threshold warnings' },
              { key: 'generalAnnouncements', label: 'General Announcements', desc: 'Receive campus-wide circulars and notices' },
            ].map(({ key, label, desc }) => (
              <div key={key} className="flex items-center justify-between gap-4 px-5 py-4 sm:px-6">
                <div className="min-w-0">
                  <p className="text-[14px] font-medium text-foreground">{label}</p>
                  <p className="mt-0.5 text-[12.5px] text-muted-foreground">{desc}</p>
                </div>
                <Switch className="shrink-0" checked={(prefs as any)[key]} onCheckedChange={(v) => handlePrefToggle(key, v)} />
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Dialog open={showView} onOpenChange={setShowView}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{viewNotice?.title}</DialogTitle></DialogHeader>
          {viewNotice && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <Badge className={CATEGORY_COLORS[viewNotice.category] || ''}>{viewNotice.category}</Badge>
                <Badge className={PRIORITY_COLORS[viewNotice.priority] || ''}>{viewNotice.priority}</Badge>
              </div>
              <p className="whitespace-pre-wrap text-[14px] leading-relaxed text-foreground">{viewNotice.description}</p>
              <div className="space-y-1 border-t border-border pt-3 font-mono text-[11px] text-muted-foreground">
                <p>Published: {viewNotice.publishAt ? new Date(viewNotice.publishAt).toLocaleString() : 'Immediately'}</p>
                {viewNotice.expiresAt && <p>Expires: {new Date(viewNotice.expiresAt).toLocaleString()}</p>}
                {viewNotice.postedBy && <p>Posted by: {viewNotice.postedBy.username}</p>}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
