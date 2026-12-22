import { useState, useEffect, useCallback } from 'react';
import { Badge } from '../../components/ui/badge';
import { Card, CardContent } from '../../components/ui/card';
import { CheckCircle2, AlertTriangle, RefreshCw, Loader2 } from 'lucide-react';

const API = '/api/v1/system';

interface ServiceSummary {
  status?: string;
  application?: { status?: string };
  database?: { status?: string };
  storage?: { status?: string };
}

export default function MonitoringPage() {
  const [health, setHealth] = useState<ServiceSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [checkedAt, setCheckedAt] = useState<Date | null>(null);

  const fetchStatus = useCallback(async () => {
    try {
      const res = await fetch(`${API}/health`, { credentials: 'include' });
      if (res.ok) {
        setHealth(await res.json());
      }
      setCheckedAt(new Date());
    } catch {
      setHealth(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  const services = [
    {
      name: 'Portal & Sign-in',
      description: 'Student, faculty, and administrator workspaces',
      ok: health?.application?.status === 'ok' || health?.status === 'ok',
    },
    {
      name: 'Academic Records',
      description: 'Courses, attendance, assignments, and exams',
      ok: health?.database?.status === 'ok',
    },
    {
      name: 'File & Media Library',
      description: 'Course materials, recordings, and submissions',
      ok: health?.storage?.status !== 'error',
    },
    {
      name: 'Campus Notifications',
      description: 'Announcements and schedule alerts',
      ok: health !== null,
    },
  ];

  const allOperational = services.every((s) => s.ok);

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-7 w-7 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-foreground/15 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="editorial-kicker text-brass flex items-center gap-2">
            <span className="inline-block h-px w-5 bg-brass" aria-hidden="true" />
            <span>Infrastructure · Availability</span>
          </p>
          <h1 className="font-display text-[30px] font-medium leading-[1.1] tracking-[-0.025em] text-foreground sm:text-[34px]">
            Platform status
          </h1>
          <p className="text-[13.5px] text-muted-foreground">
            High-level availability across core campus services.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchStatus}
          className="inline-flex h-9 w-fit items-center gap-2 rounded-sm border border-foreground/20 bg-card px-3.5 text-[12.5px] font-medium text-foreground transition-colors hover:border-foreground/40 hover:bg-secondary/70"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      <Card className={allOperational ? 'border-l-2 border-l-pine-600 dark:border-l-pine-400' : 'border-l-2 border-l-brass'}>
        <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-center gap-3">
            {allOperational ? (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-pine-600 dark:text-pine-300" />
            ) : (
              <AlertTriangle className="h-5 w-5 shrink-0 text-brass-600 dark:text-brass-300" />
            )}
            <div>
              <p className="font-display text-[19px] font-medium leading-snug text-foreground">
                {allOperational ? 'All campus services are operational' : 'Some services need attention'}
              </p>
              <p className="font-mono text-[11px] tabular-nums text-muted-foreground">
                {checkedAt
                  ? `Last checked at ${checkedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                  : 'Status check unavailable'}
              </p>
            </div>
          </div>
          <Badge variant={allOperational ? 'success' : 'warning'} className="w-fit shrink-0">
            {allOperational ? 'Healthy' : 'Attention'}
          </Badge>
        </CardContent>
      </Card>

      <Card className="overflow-hidden">
        <CardContent className="divide-y divide-border p-0">
          {services.map((service) => (
            <div
              key={service.name}
              className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 sm:gap-4"
            >
              <div className="min-w-0">
                <p className="text-[14px] font-medium text-foreground">{service.name}</p>
                <p className="mt-0.5 text-[12.5px] text-muted-foreground">{service.description}</p>
              </div>
              <Badge variant={service.ok ? 'success' : 'warning'} className="shrink-0">
                {service.ok ? 'Operational' : 'Check pending'}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>

      <p className="font-mono text-[11px] text-muted-foreground">
        Detailed technical diagnostics and server logs are hidden from the portal and managed privately by campus IT.
      </p>
    </div>
  );
}
