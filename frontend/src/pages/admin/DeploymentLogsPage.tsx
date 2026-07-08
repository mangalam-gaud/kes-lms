import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Loader2, GitBranch, CheckCircle, XCircle } from 'lucide-react';
import { formatDate } from '../../lib/utils';

const API = '/api/v1/system';

export default function DeploymentLogsPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API}/logs`, { credentials: 'include' });
        if (res.ok) { const json = await res.json(); setLogs(json.data || []); }
      } catch { /* noop */ } finally { setLoading(false); }
    })();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <GitBranch className="h-5 w-5" />
        <h1 className="text-2xl font-bold">Deployment Logs</h1>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Deployment History</CardTitle></CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>
          ) : logs.length === 0 ? (
            <p className="text-center py-8 text-muted-foreground">No deployment logs recorded</p>
          ) : (
            <div className="divide-y">
              {logs.map((log: any) => (
                <div key={log.id} className="flex items-start gap-3 p-4">
                  {log.status === 'success' ? <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 shrink-0" /> : <XCircle className="h-4 w-4 text-red-600 mt-0.5 shrink-0" />}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm">{log.action}</span>
                      <Badge className={log.status === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}>{log.status}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{log.details}</p>
                    <p className="text-xs text-muted-foreground mt-1">{log.timestamp ? formatDate(log.timestamp) : ''}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
