import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Loader2, ShieldAlert, ShieldCheck } from 'lucide-react';
import { formatDate } from '../../lib/utils';

const API = '/api/v1/system';

export default function SecurityLogsPage() {
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API}/security-events`, { credentials: 'include' });
        if (res.ok) { const json = await res.json(); setEvents(json.data || []); }
      } catch { /* noop */ } finally { setLoading(false); }
    })();
  }, []);

  const severityColor = (sev: string) => {
    switch (sev) {
      case 'critical': return 'bg-red-100 text-red-800';
      case 'high': return 'bg-orange-100 text-orange-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-blue-100 text-blue-800';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <ShieldAlert className="h-5 w-5" />
        <h1 className="text-2xl font-bold">Security Logs</h1>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Security Events</CardTitle></CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>
          ) : events.length === 0 ? (
            <div className="text-center py-12">
              <ShieldCheck className="h-12 w-12 mx-auto text-green-500 mb-2" />
              <p className="text-muted-foreground">No security events recorded</p>
            </div>
          ) : (
            <div className="divide-y">
              {events.map((ev: any) => (
                <div key={ev.id} className="flex items-start gap-3 p-4">
                  <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm">{ev.eventType}</span>
                      <Badge className={severityColor(ev.severity)}>{ev.severity}</Badge>
                      {ev.resolved && <Badge variant="outline" className="text-xs">Resolved</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{ev.details}</p>
                    <p className="text-xs text-muted-foreground mt-1">Source: {ev.source}</p>
                    <p className="text-xs text-muted-foreground">{ev.timestamp ? formatDate(ev.timestamp) : ''}</p>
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
