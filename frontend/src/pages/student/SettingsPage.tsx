import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Label } from '../../components/ui/label';
import { Switch } from '../../components/ui/switch';
import { useTheme } from '../../contexts/ThemeContext';
import { Moon, Sun, Bell, BellOff, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useOnlineStatus } from '../../pwa/registerSW';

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

  const handlePushSubscribe = async () => {
    if (!('Notification' in window)) {
      toast.error('Push notifications not supported in this browser');
      return;
    }
    if (Notification.permission === 'denied') {
      toast.error('Notification permission was denied. Update it in browser settings.');
      return;
    }
    if (Notification.permission === 'granted') {
      toast('Notifications are already enabled');
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      toast.success('Notifications enabled!');
    } else {
      toast.error('Notification permission denied');
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-3">
        <Loader2 className="h-6 w-6 animate-spin text-brass" />
        <p className="editorial-kicker text-muted-foreground">Loading preferences</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="space-y-1.5 border-b border-foreground/15 pb-5">
        <p className="editorial-kicker flex items-center gap-2 text-brass">
          <span className="inline-block h-px w-5 bg-brass" aria-hidden="true" />
          <span>Reading desk preferences</span>
        </p>
        <h1 className="font-display text-[30px] font-medium leading-[1.08] tracking-[-0.025em] text-foreground sm:text-[34px]">
          Settings
        </h1>
        <p className="text-[13.5px] text-muted-foreground">
          Configure appearance, notification delivery, and offline portal access.
        </p>
      </div>

      <Card>
        <CardHeader className="border-b border-border pb-4">
          <CardTitle>Appearance</CardTitle>
        </CardHeader>
        <CardContent className="pt-5 sm:pt-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-[13.5px] text-foreground">
              {theme === 'dark' ? <Moon className="h-4 w-4 text-brass" /> : <Sun className="h-4 w-4 text-brass" />}
              <span>{theme === 'dark' ? 'Late-night reading room' : 'Warm linen daylight'}</span>
            </div>
            <div className="flex divide-x divide-border rounded-sm border border-border bg-secondary/40">
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`px-3.5 py-1.5 text-[12.5px] font-medium transition-colors ${
                  theme === 'light'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                }`}
              >
                Light
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`px-3.5 py-1.5 text-[12.5px] font-medium transition-colors ${
                  theme === 'dark'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                }`}
              >
                Dark
              </button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b border-border pb-4">
          <CardTitle>Notification Preferences</CardTitle>
        </CardHeader>
        <CardContent className="p-0 sm:p-0">
          {!prefs ? (
            <p className="p-5 font-mono text-[12px] text-muted-foreground">Loading preferences…</p>
          ) : (
            <div className="divide-y divide-border">
              <div className="flex items-center justify-between gap-4 px-5 py-4 sm:px-6">
                <div className="flex min-w-0 items-center gap-2.5">
                  <Bell className="h-4 w-4 shrink-0 text-brass" />
                  <Label className="text-[13.5px] text-foreground">Push Notifications</Label>
                </div>
                <Switch className="shrink-0" checked={prefs.pushNotifications} onCheckedChange={() => togglePref('pushNotifications')} disabled={saving} />
              </div>
              <div className="flex items-center justify-between gap-4 px-5 py-4 sm:px-6">
                <div className="flex min-w-0 items-center gap-2.5">
                  <BellOff className="h-4 w-4 shrink-0 text-brass" />
                  <Label className="text-[13.5px] text-foreground">Email Notifications</Label>
                </div>
                <Switch className="shrink-0" checked={prefs.emailNotifications} onCheckedChange={() => togglePref('emailNotifications')} disabled={saving} />
              </div>
              <div className="flex items-center justify-between gap-4 px-5 py-4 sm:px-6">
                <Label className="min-w-0 text-[13.5px] text-foreground">Assignment Alerts</Label>
                <Switch className="shrink-0" checked={prefs.assignmentAlerts} onCheckedChange={() => togglePref('assignmentAlerts')} disabled={saving} />
              </div>
              <div className="flex items-center justify-between gap-4 px-5 py-4 sm:px-6">
                <Label className="min-w-0 text-[13.5px] text-foreground">Exam Alerts</Label>
                <Switch className="shrink-0" checked={prefs.examAlerts} onCheckedChange={() => togglePref('examAlerts')} disabled={saving} />
              </div>
              <div className="flex items-center justify-between gap-4 px-5 py-4 sm:px-6">
                <Label className="min-w-0 text-[13.5px] text-foreground">Attendance Alerts</Label>
                <Switch className="shrink-0" checked={prefs.attendanceAlerts} onCheckedChange={() => togglePref('attendanceAlerts')} disabled={saving} />
              </div>
              <div className="flex items-center justify-between gap-4 px-5 py-4 sm:px-6">
                <Label className="min-w-0 text-[13.5px] text-foreground">General Announcements</Label>
                <Switch className="shrink-0" checked={prefs.generalAnnouncements} onCheckedChange={() => togglePref('generalAnnouncements')} disabled={saving} />
              </div>
              <div className="px-5 py-4 sm:px-6">
                <Button size="sm" variant="outline" onClick={handlePushSubscribe}>Request Push Permission</Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b border-border pb-4">
          <CardTitle>Portal Access</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-border p-0 text-[13.5px] sm:p-0">
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 sm:gap-4 sm:px-6">
            <span className="editorial-kicker text-muted-foreground">Connection</span>
            <span className={online ? 'font-mono text-[11px] uppercase tracking-[0.06em] text-pine-600 dark:text-pine-300' : 'font-mono text-[11px] uppercase tracking-[0.06em] text-oxblood-600 dark:text-oxblood-300'}>
              {online ? 'Connected' : 'Offline mode'}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 sm:gap-4 sm:px-6">
            <span className="editorial-kicker text-muted-foreground">Portal address</span>
            <span className="break-all font-mono text-[12px] text-foreground">keslms.ai.studio</span>
          </div>
          <p className="px-5 py-3.5 font-mono text-[11px] text-muted-foreground sm:px-6">
            To switch to a different account, sign out first and sign in again with the next account’s credentials.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
