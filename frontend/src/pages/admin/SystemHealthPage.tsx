import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Progress } from '../../components/ui/progress';
import { Loader2, Activity, Database, HardDrive, Cpu } from 'lucide-react';

const API = '/api/v1/system';

export default function SystemHealthPage() {
  const [health, setHealth] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API}/health`, { credentials: 'include' });
        const json = await res.json();
        if (res.ok) setHealth(json);
      } catch { /* noop */ } finally { setLoading(false); }
    })();
  }, []);

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">System Health</h1>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">System Status</CardTitle>
            <Activity className="h-4 w-4" />
          </CardHeader>
          <CardContent>
            <Badge className={health?.status === 'ok' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}>
              {health?.status || 'unknown'}
            </Badge>
            <p className="text-xs text-muted-foreground mt-2">Uptime: {Math.floor((health?.uptime || 0) / 3600)}h</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Database</CardTitle>
            <Database className="h-4 w-4" />
          </CardHeader>
          <CardContent>
            <Badge className={health?.database?.status === 'ok' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}>
              {health?.database?.status || 'unknown'}
            </Badge>
            <p className="text-xs text-muted-foreground mt-2">Latency: {health?.database?.latency || 0}ms</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Storage</CardTitle>
            <HardDrive className="h-4 w-4" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{health?.storage?.usagePercent || 0}%</p>
            <Progress value={health?.storage?.usagePercent || 0} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Application</CardTitle>
            <Cpu className="h-4 w-4" />
          </CardHeader>
          <CardContent>
            <p className="text-sm">v{health?.version || 'N/A'}</p>
            <p className="text-xs text-muted-foreground mt-1">
              Memory: {Math.round((health?.application?.memory?.heapUsed || 0) / 1024 / 1024)}MB
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Health Details</CardTitle></CardHeader>
        <CardContent>
          <pre className="text-xs bg-muted p-4 rounded-lg overflow-auto max-h-96">
            {JSON.stringify(health, null, 2)}
          </pre>
        </CardContent>
      </Card>
    </div>
  );
}
