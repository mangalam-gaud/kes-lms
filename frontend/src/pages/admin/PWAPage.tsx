import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Smartphone, Bell, Download, Activity, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { formatDate } from '../../lib/utils';
import {
  CHART_AXIS_TICK,
  CHART_CURSOR_FILL,
  CHART_GRID_STROKE,
  CHART_PALETTE,
  CHART_TOOLTIP_ITEM_STYLE,
  CHART_TOOLTIP_LABEL_STYLE,
  CHART_TOOLTIP_STYLE,
  ChartEmpty,
  DashboardHero,
  MetricLedgerStrip,
} from '../../components/dashboard/DashboardPrimitives';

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
      <DashboardHero
        eyebrow="Distribution · Progressive web app"
        title="PWA settings & analytics"
        description="Install adoption, push subscriptions, offline support, and client event activity."
      />

      <MetricLedgerStrip
        items={[
          { label: 'App installs', value: analytics?.installCount ?? 0, icon: Smartphone, hint: `${analytics?.lastWeekInstallCount ?? 0} this week` },
          { label: 'Push subscriptions', value: analytics?.totalSubscriptions ?? 0, icon: Bell, tone: 'brass' },
          { label: 'Downloads', value: analytics?.downloadsCount ?? 0, icon: Download },
          { label: 'Events (7 days)', value: analytics?.lastWeekEventCount ?? 0, icon: Activity, tone: 'emerald' },
        ]}
      />

      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <CardHeader className="border-b border-border py-4"><CardTitle>Event Distribution</CardTitle></CardHeader>
          <CardContent className="pt-5">
            {!analytics?.eventCounts?.length ? (
              <ChartEmpty text="No events recorded yet." />
            ) : (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={analytics.eventCounts}>
                  <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_STROKE} vertical={false} />
                  <XAxis dataKey="eventType" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} angle={-20} textAnchor="end" height={60} minTickGap={8} />
                  <YAxis width={32} tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={CHART_TOOLTIP_STYLE}
                    itemStyle={CHART_TOOLTIP_ITEM_STYLE}
                    labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                    cursor={CHART_CURSOR_FILL}
                  />
                  <Bar dataKey="count" fill={CHART_PALETTE.cobalt} name="Events" radius={[1, 1, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b border-border py-4"><CardTitle>Recent PWA Events</CardTitle></CardHeader>
          <CardContent className="max-h-[300px] overflow-y-auto pt-3 scrollbar-hide">
            {!analytics?.recentEvents?.length ? (
              <ChartEmpty text="No events recorded yet." />
            ) : (
              <div className="divide-y divide-border">
                {analytics.recentEvents.map((e) => (
                  <div key={e.id} className="flex items-start justify-between gap-3 py-2.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Badge variant="outline" className="shrink-0">{e.eventType}</Badge>
                      <p className="truncate text-[13px] text-foreground">{e.username || 'Anonymous'}</p>
                    </div>
                    <p className="shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground">{formatDate(e.createdAt)}</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="border-b border-border py-4"><CardTitle>PWA Configuration</CardTitle></CardHeader>
        <CardContent className="pt-5">
          <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1 border-b border-border pb-3">
              <p className="editorial-kicker text-muted-foreground">Application name</p>
              <p className="text-[13.5px] font-medium text-foreground">KES LMS</p>
            </div>
            <div className="space-y-1 border-b border-border pb-3">
              <p className="editorial-kicker text-muted-foreground">Display mode</p>
              <p className="text-[13.5px] font-medium text-foreground">Standalone</p>
            </div>
            <div className="space-y-1 border-b border-border pb-3">
              <p className="editorial-kicker text-muted-foreground">Theme color</p>
              <p className="flex items-center gap-2 text-[13.5px] font-medium text-foreground">
                <span className="inline-block h-3 w-3 rounded-[1px] border border-border bg-primary" aria-hidden="true" />
                <span>Oxford Pine</span>
              </p>
            </div>
            <div className="space-y-1 border-b border-border pb-3 sm:border-b-0 sm:pb-0">
              <p className="editorial-kicker text-muted-foreground">Caching strategy</p>
              <p className="text-[13px] text-muted-foreground">Network First (API) / Cache First (Static)</p>
            </div>
            <div className="space-y-1 border-b border-border pb-3 sm:border-b-0 sm:pb-0">
              <p className="editorial-kicker text-muted-foreground">Offline support</p>
              <Badge variant="success">Enabled</Badge>
            </div>
            <div className="space-y-1">
              <p className="editorial-kicker text-muted-foreground">Push notifications</p>
              <Badge variant={analytics?.totalSubscriptions ? 'success' : 'secondary'}>
                {analytics?.totalSubscriptions ? 'Active' : 'No subscribers'}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
