import { useState, useEffect, useCallback } from 'react';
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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-medium tracking-tight text-foreground">
            Platform Status
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            High-level availability across core campus services.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchStatus}
          className="inline-flex h-9 w-fit items-center gap-2 rounded-lg border border-border bg-secondary px-3.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-center gap-3">
            {allOperational ? (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-[#00b090]" />
            ) : (
              <AlertTriangle className="h-5 w-5 shrink-0 text-brass-600 dark:text-brass-300" />
            )}
            <div>
              <p className="text-base font-medium text-foreground">
                {allOperational ? 'All campus services are operational' : 'Some services need attention'}
              </p>
              <p className="text-xs text-muted-foreground">
                {checkedAt
                  ? `Last checked at ${checkedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                  : 'Status check unavailable'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="divide-y divide-border p-0">
          {services.map((service) => (
            <div
              key={service.name}
              className="flex flex-wrap items-center justify-between gap-2 px-4 py-3.5 sm:gap-4 sm:px-6 sm:py-4"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground">{service.name}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{service.description}</p>
              </div>
              <span
                className={
                  service.ok
                    ? 'shrink-0 text-xs font-medium text-[#00d6ae]'
                    : 'shrink-0 text-xs font-medium text-brass-600 dark:text-brass-300'
                }
              >
                {service.ok ? 'Operational' : 'Check pending'}
              </span>
            </div>
          ))}
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">
        Detailed technical diagnostics and server logs are hidden from the portal and managed privately by campus IT.
      </p>
    </div>
  );
}
