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
  GENERAL: 'bg-secondary text-muted-foreground border border-border',
  ACADEMIC: 'bg-harbour-500/10 text-harbour-600 dark:bg-harbour-400/15 dark:text-harbour-300 border border-harbour-500/25 dark:border-harbour-400/30',
  EXAMINATION: 'bg-pine-600/10 text-pine-700 dark:bg-pine-400/15 dark:text-pine-300 border border-pine-600/25 dark:border-pine-400/30',
  ASSIGNMENT: 'bg-harbour-500/10 text-harbour-600 dark:bg-harbour-400/15 dark:text-harbour-300 border border-harbour-500/25 dark:border-harbour-400/30',
  ATTENDANCE: 'bg-pine-600/10 text-pine-700 dark:bg-pine-400/15 dark:text-pine-300 border border-pine-600/25 dark:border-pine-400/30',
  EVENT: 'bg-oxblood-500/10 text-oxblood-600 dark:bg-oxblood-400/15 dark:text-oxblood-300 border border-oxblood-500/25 dark:border-oxblood-400/30',
  PLACEMENT: 'bg-pine-600/10 text-pine-700 dark:bg-pine-400/15 dark:text-pine-300 border border-pine-600/25 dark:border-pine-400/30',
  SYSTEM: 'bg-secondary text-muted-foreground border border-border',
  EMERGENCY: 'bg-oxblood-500/10 text-oxblood-600 dark:bg-oxblood-400/15 dark:text-oxblood-300 border border-oxblood-500/25 dark:border-oxblood-400/30',
};

const PRIORITY_COLORS: Record<string, string> = {
  LOW: 'bg-secondary text-muted-foreground border border-border',
  NORMAL: 'bg-harbour-500/10 text-harbour-600 dark:bg-harbour-400/15 dark:text-harbour-300 border border-harbour-500/25 dark:border-harbour-400/30',
  HIGH: 'bg-brass-500/15 text-brass-600 dark:bg-brass-400/15 dark:text-brass-300 border border-brass-500/25 dark:border-brass-400/30',
  URGENT: 'bg-oxblood-500/10 text-oxblood-600 dark:bg-oxblood-400/15 dark:text-oxblood-300 border border-oxblood-500/25 dark:border-oxblood-400/30',
};

const NOTIF_TYPE_COLORS: Record<string, string> = {
  INFORMATION: 'bg-harbour-500/10 text-harbour-600 dark:bg-harbour-400/15 dark:text-harbour-300 border border-harbour-500/25 dark:border-harbour-400/30',
  SUCCESS: 'bg-pine-600/10 text-pine-700 dark:bg-pine-400/15 dark:text-pine-300 border border-pine-600/25 dark:border-pine-400/30',
  WARNING: 'bg-brass-500/15 text-brass-600 dark:bg-brass-400/15 dark:text-brass-300 border border-brass-500/25 dark:border-brass-400/30',
  ERROR: 'bg-oxblood-500/10 text-oxblood-600 dark:bg-oxblood-400/15 dark:text-oxblood-300 border border-oxblood-500/25 dark:border-oxblood-400/30',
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
      case 'SUCCESS': return <CheckCircle className="h-4 w-4 text-pine-600 dark:text-pine-400" />;
      case 'WARNING': return <AlertTriangle className="h-4 w-4 text-brass-600 dark:text-brass-300" />;
      case 'ERROR': return <XCircle className="h-4 w-4 text-oxblood-600 dark:text-oxblood-300" />;
      default: return <Info className="h-4 w-4 text-harbour-600 dark:text-harbour-300" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="flex flex-wrap items-center gap-2 text-xl font-bold sm:text-2xl">
          {activeTab === 'notices' && <><Megaphone className="h-5 w-5 sm:h-6 sm:w-6 shrink-0" /> Notice Board</>}
          {activeTab === 'notifications' && <><Bell className="h-5 w-5 sm:h-6 sm:w-6 shrink-0" /> Notifications{unreadCount > 0 && <Badge className="bg-primary">{unreadCount}</Badge>}</>}
          {activeTab === 'preferences' && <><Settings className="h-5 w-5 sm:h-6 sm:w-6 shrink-0" /> Notification Preferences</>}
        </h1>
      </div>

      <div className="flex gap-2 overflow-x-auto border-b pb-2">
        <Button className="shrink-0 whitespace-nowrap" variant={activeTab === 'notices' ? 'default' : 'ghost'} size="sm" onClick={() => setActiveTab('notices')}><Megaphone className="h-4 w-4 mr-1" /> Notices</Button>
        <Button className="shrink-0 whitespace-nowrap" variant={activeTab === 'notifications' ? 'default' : 'ghost'} size="sm" onClick={() => setActiveTab('notifications')}><Bell className="h-4 w-4 mr-1" /> Notifications{unreadCount > 0 && <Badge className="ml-1 bg-primary text-xs">{unreadCount}</Badge>}</Button>
        <Button className="shrink-0 whitespace-nowrap" variant={activeTab === 'preferences' ? 'default' : 'ghost'} size="sm" onClick={() => setActiveTab('preferences')}><Settings className="h-4 w-4 mr-1" /> Preferences</Button>
      </div>

      {activeTab === 'notices' && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative w-full sm:flex-1 sm:min-w-[200px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input className="pl-9" placeholder="Search notices..." value={search} onChange={(e) => setSearch(e.target.value)} />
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
          <CardContent>
            {loading ? (
              <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
            ) : notices.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Megaphone className="h-12 w-12 mx-auto mb-3 opacity-30" />
                <p>No notices available</p>
              </div>
            ) : (
              <div className="space-y-3">
                {notices.map((n) => (
                  <Card key={n.id} className="hover:shadow-sm transition-shadow cursor-pointer" onClick={() => { setViewNotice(n); setShowView(true); }}>
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold truncate">{n.title}</h3>
                          <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{n.description}</p>
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            <Badge className={CATEGORY_COLORS[n.category] || ''}>{n.category}</Badge>
                            <Badge className={PRIORITY_COLORS[n.priority] || ''}>{n.priority}</Badge>
                          </div>
                        </div>
                        <div className="text-xs text-muted-foreground text-right shrink-0">
                          {n.publishAt && <p>{new Date(n.publishAt).toLocaleDateString()}</p>}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {activeTab === 'notifications' && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-muted-foreground">{unreadCount} unread</p>
              <Button variant="outline" size="sm" onClick={handleMarkAllRead} disabled={unreadCount === 0}>
                <CheckCheck className="h-4 w-4 mr-1" /> Mark All Read
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {notifs.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Bell className="h-12 w-12 mx-auto mb-3 opacity-30" />
                <p>No notifications</p>
              </div>
            ) : (
              <div className="space-y-2">
                {notifs.map((n) => (
                  <div key={n.id} className={`flex items-start gap-3 p-3 rounded-lg cursor-pointer hover:bg-secondary/60 ${n.status === 'UNREAD' ? 'bg-primary/5 border border-primary/20' : ''}`}
                    onClick={() => { if (n.status === 'UNREAD') handleMarkRead(n.id); }}>
                    <div className="mt-0.5">{notifIcon(n.type)}</div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className={`text-sm ${n.status === 'UNREAD' ? 'font-semibold' : ''}`}>{n.title}</p>
                        <span className="text-xs text-muted-foreground shrink-0">{new Date(n.createdAt).toLocaleDateString()}</span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">{n.message}</p>
                      <div className="flex gap-1 mt-1">
                        <Badge className={NOTIF_TYPE_COLORS[n.type] || ''} variant="outline">{n.type}</Badge>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="flex justify-center mt-4 gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
              <Button variant="outline" size="sm" disabled={page >= notifTotalPages} onClick={() => setPage(p => p + 1)}>Next</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === 'preferences' && (
        <Card>
          <CardHeader><CardTitle>Notification Preferences</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {[
              { key: 'emailNotifications', label: 'Email Notifications', desc: 'Receive notifications via email' },
              { key: 'pushNotifications', label: 'Push Notifications', desc: 'Receive push notifications on your device' },
              { key: 'assignmentAlerts', label: 'Assignment Alerts', desc: 'Get notified about new assignments and due dates' },
              { key: 'examAlerts', label: 'Exam Alerts', desc: 'Get notified about exam schedules and results' },
              { key: 'attendanceAlerts', label: 'Attendance Alerts', desc: 'Get notified about attendance updates and low attendance' },
              { key: 'generalAnnouncements', label: 'General Announcements', desc: 'Receive general announcements and notices' },
            ].map(({ key, label, desc }) => (
              <div key={key} className="flex items-center justify-between gap-4 py-2">
                <div className="min-w-0">
                  <p className="font-medium">{label}</p>
                  <p className="text-sm text-muted-foreground">{desc}</p>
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
              <p className="text-sm whitespace-pre-wrap">{viewNotice.description}</p>
              <div className="text-xs text-muted-foreground space-y-1">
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
