import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Smartphone, Bell, Download, Activity, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { formatDate } from '../../lib/utils';

const API_BASE = '/api/v1/pwa';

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

interface PWAAnalytics {
  installCount: number;
  totalSubscriptions: number;
  eventCounts: { eventType: string; count: number }[];
  lastWeekInstallCount: number;
  lastWeekEventCount: number;
  downloadsCount: number;
  recentEvents: { id: string; eventType: string; username: string | null; metadata: any; createdAt: string }[];
}

export default function PWAPage() {
  const [analytics, setAnalytics] = useState<PWAAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const json = await fetchApi('/analytics');
        if (json.success) setAnalytics(json.data);
      } catch { toast.error('Failed to load PWA analytics'); } finally { setLoading(false); }
    })();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">PWA Settings & Analytics</h1>

      <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">App Installs</CardTitle>
            <Smartphone className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{analytics?.installCount ?? 0}</p>
            <p className="text-xs text-muted-foreground">{analytics?.lastWeekInstallCount ?? 0} this week</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Push Subscriptions</CardTitle>
            <Bell className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{analytics?.totalSubscriptions ?? 0}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Downloads</CardTitle>
            <Download className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{analytics?.downloadsCount ?? 0}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Events (7 days)</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{analytics?.lastWeekEventCount ?? 0}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">Event Distribution</CardTitle></CardHeader>
          <CardContent>
            {!analytics?.eventCounts?.length ? (
              <p className="text-sm text-muted-foreground">No events yet</p>
            ) : (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={analytics.eventCounts}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="eventType" tick={{ fontSize: 10 }} angle={-20} textAnchor="end" height={60} minTickGap={8} />
                  <YAxis width={32} tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#3b82f6" name="Events" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Recent PWA Events</CardTitle></CardHeader>
          <CardContent className="max-h-[300px] overflow-y-auto">
            {!analytics?.recentEvents?.length ? (
              <p className="text-sm text-muted-foreground">No events yet</p>
            ) : (
              <div className="space-y-2">
                {analytics.recentEvents.map(e => (
                  <div key={e.id} className="flex items-start gap-2 text-sm border-b pb-2 last:border-0">
                    <Badge variant="outline" className="shrink-0">{e.eventType}</Badge>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs truncate">{e.username || 'Anonymous'}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(e.createdAt)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">PWA Configuration</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1">
              <p className="text-sm font-medium">Application Name</p>
              <p className="text-sm text-muted-foreground">KES LMS</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium">Display Mode</p>
              <p className="text-sm text-muted-foreground">Standalone</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium">Theme Color</p>
              <p className="text-sm text-muted-foreground">#1e40af</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium">Caching Strategy</p>
              <p className="text-sm text-muted-foreground">Network First (API) / Cache First (Static)</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium">Offline Support</p>
              <Badge>Enabled</Badge>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium">Push Notifications</p>
              <Badge>{analytics?.totalSubscriptions ? 'Active' : 'No subscribers'}</Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
