import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Label } from '../../components/ui/label';
import { Switch } from '../../components/ui/switch';
import { useTheme } from '../../contexts/ThemeContext';
import { Moon, Sun, Bell } from 'lucide-react';
import toast from 'react-hot-toast';
import { useOnlineStatus } from '../../pwa/registerSW';
import PageLoader from '@/components/common/PageLoader';
import { DashboardHero } from '@/components/dashboard/DashboardPrimitives';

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

interface NotificationPrefs {
  emailNotifications: boolean;
  pushNotifications: boolean;
  assignmentAlerts: boolean;
  examAlerts: boolean;
  attendanceAlerts: boolean;
  generalAnnouncements: boolean;
}

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const online = useOnlineStatus();
  const [prefs, setPrefs] = useState<NotificationPrefs | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const json = await fetchApi('/preferences');
        if (json.success) setPrefs(json.data);
      } catch { toast.error('Failed to load preferences'); } finally { setLoading(false); }
    })();
  }, []);

  const togglePref = async (key: keyof NotificationPrefs) => {
    if (!prefs) return;
    const updated = { ...prefs, [key]: !prefs[key] };
    setPrefs(updated);
    setSaving(true);
    try {
      await fetchApi('/preferences', { method: 'PUT', body: JSON.stringify(updated) });
    } catch { toast.error('Failed to update preference'); setPrefs(prefs); } finally { setSaving(false); }
  };

  if (loading) return <PageLoader message="Loading preferences..." />;

  const prefRows: { key: keyof NotificationPrefs; label: string; icon?: boolean }[] = [
    { key: 'pushNotifications', label: 'Push Notifications', icon: true },
    { key: 'emailNotifications', label: 'Email Notifications' },
    { key: 'assignmentAlerts', label: 'Assignment Alerts' },
    { key: 'examAlerts', label: 'Exam Alerts' },
    { key: 'attendanceAlerts', label: 'Attendance Alerts' },
    { key: 'generalAnnouncements', label: 'General Announcements' },
  ];

  return (
    <div className="space-y-6">
      <DashboardHero
        eyebrow="Workspace preferences"
        title="Settings"
        description="Configure reading room appearance, notification delivery, and portal session details."
      />

      <Card>
        <CardHeader className="border-b border-border pb-4">
          <p className="editorial-kicker text-brass">Reading room</p>
          <CardTitle>Theme</CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-[13.5px] text-foreground">
              {theme === 'dark' ? <Moon className="h-4 w-4 text-brass" /> : <Sun className="h-4 w-4 text-brass" />}
              <span>Appearance</span>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant={theme === 'light' ? 'default' : 'outline'} onClick={() => setTheme('light')}>
                Light
              </Button>
              <Button size="sm" variant={theme === 'dark' ? 'default' : 'outline'} onClick={() => setTheme('dark')}>
                Dark
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b border-border pb-4">
          <p className="editorial-kicker text-brass">Dispatches</p>
          <CardTitle>Notification Preferences</CardTitle>
        </CardHeader>
        <CardContent className="pt-2">
          {!prefs ? (
            <p className="py-4 font-mono text-xs text-muted-foreground">Loading preferences...</p>
          ) : (
            <div className="divide-y divide-border/70">
              {prefRows.map((row) => (
                <div key={row.key} className="flex items-center justify-between gap-4 py-3.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    {row.icon && <Bell className="h-3.5 w-3.5 shrink-0 text-brass" />}
                    <Label htmlFor={`pref-${row.key}`} className="text-[13.5px] font-normal text-foreground">
                      {row.label}
                    </Label>
                  </div>
                  <Switch
                    id={`pref-${row.key}`}
                    className="shrink-0"
                    checked={prefs[row.key]}
                    onCheckedChange={() => togglePref(row.key)}
                    disabled={saving}
                  />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b border-border pb-4">
          <p className="editorial-kicker text-brass">Session info</p>
          <CardTitle>Portal Access</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 pt-4 text-[13.5px]">
          <dl className="divide-y divide-border/70">
            <div className="flex flex-wrap items-center justify-between gap-2 py-2.5 sm:gap-4">
              <dt className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground">Connection</dt>
              <dd
                className={
                  online
                    ? 'font-mono text-xs font-medium uppercase tracking-[0.06em] text-pine-600 dark:text-pine-300'
                    : 'font-mono text-xs font-medium uppercase tracking-[0.06em] text-oxblood-600 dark:text-oxblood-300'
                }
              >
                {online ? 'Connected' : 'Offline mode'}
              </dd>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 py-2.5 sm:gap-4">
              <dt className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground">Portal address</dt>
              <dd className="break-all font-mono text-xs text-foreground">keslms.ai.studio</dd>
            </div>
          </dl>
          <p className="border-t border-border pt-3 text-[12.5px] leading-relaxed text-muted-foreground">
            To switch to a different account, sign out first and sign in again with the next account’s credentials.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
