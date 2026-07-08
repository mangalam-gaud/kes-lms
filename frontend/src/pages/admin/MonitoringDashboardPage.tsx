import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Loader2, Cpu, HardDrive, Activity, Server } from 'lucide-react';

const API = '/api/v1/system';

export default function MonitoringDashboardPage() {
  const [health, setHealth] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchHealth = async () => {
    try {
      const res = await fetch(`${API}/health`, { credentials: 'include' });
      if (res.ok) setHealth(await res.json());
    } catch { /* noop */ } finally { setLoading(false); }
  };

  useEffect(() => {
    fetchHealth();
    const interval = setInterval(fetchHealth, 30000);
    return () => clearInterval(interval);
  }, []);

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Monitoring Dashboard</h1>
        <Badge variant="outline" className="text-xs">Auto-refreshes every 30s</Badge>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">CPU Load</CardTitle></CardHeader>
          <CardContent>
            <div className="flex items-center gap-2"><Cpu className="h-4 w-4" /><span className="text-2xl font-bold">{health?.application?.cpu?.loadAvg?.[0]?.toFixed(2) || '0.00'}</span></div>
          </CardContent>
        </Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Memory (Heap)</CardTitle></CardHeader>
          <CardContent>
            <div className="flex items-center gap-2"><Server className="h-4 w-4" /><span className="text-2xl font-bold">{Math.round((health?.application?.memory?.heapUsed || 0) / 1024 / 1024)} MB</span></div>
          </CardContent>
        </Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Disk Usage</CardTitle></CardHeader>
          <CardContent>
            <div className="flex items-center gap-2"><HardDrive className="h-4 w-4" /><span className="text-2xl font-bold">{health?.storage?.usagePercent || 0}%</span></div>
          </CardContent>
        </Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Uptime</CardTitle></CardHeader>
          <CardContent>
            <div className="flex items-center gap-2"><Activity className="h-4 w-4" /><span className="text-2xl font-bold">{Math.floor((health?.uptime || 0) / 3600)}h</span></div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Service Status</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex justify-between items-center"><span>Application</span><Badge className="bg-green-100 text-green-800">{health?.application?.status || 'unknown'}</Badge></div>
            <div className="flex justify-between items-center"><span>Database</span><Badge className={health?.database?.status === 'ok' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}>{health?.database?.status || 'unknown'}</Badge></div>
            <div className="flex justify-between items-center"><span>Storage</span><Badge className={health?.storage?.status === 'ok' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}>{health?.storage?.status || 'unknown'}</Badge></div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Raw Metrics</CardTitle></CardHeader>
        <CardContent>
          <pre className="text-xs bg-muted p-4 rounded-lg overflow-auto max-h-60">{JSON.stringify(health, null, 2)}</pre>
        </CardContent>
      </Card>
    </div>
  );
}
