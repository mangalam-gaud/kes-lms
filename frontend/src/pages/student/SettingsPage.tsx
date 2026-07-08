import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Label } from '../../components/ui/label';
import { Switch } from '../../components/ui/switch';
import { Badge } from '../../components/ui/badge';
import { useTheme } from '../../contexts/ThemeContext';
import { Moon, Sun, Bell, BellOff, HardDrive, Smartphone, Loader2 } from 'lucide-react';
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
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Settings</h1>

      <Card>
        <CardHeader><CardTitle className="text-base">Theme</CardTitle></CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {theme === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              <span className="text-sm">Appearance</span>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant={theme === 'light' ? 'default' : 'outline'} onClick={() => setTheme('light')}>Light</Button>
              <Button size="sm" variant={theme === 'dark' ? 'default' : 'outline'} onClick={() => setTheme('dark')}>Dark</Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Notification Preferences</CardTitle></CardHeader>
        <CardContent>
          {!prefs ? (
            <p className="text-sm text-muted-foreground">Loading preferences...</p>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bell className="h-4 w-4" />
                  <Label className="text-sm">Push Notifications</Label>
                </div>
                <Switch checked={prefs.pushNotifications} onCheckedChange={() => togglePref('pushNotifications')} disabled={saving} />
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BellOff className="h-4 w-4" />
                  <Label className="text-sm">Email Notifications</Label>
                </div>
                <Switch checked={prefs.emailNotifications} onCheckedChange={() => togglePref('emailNotifications')} disabled={saving} />
              </div>
              <div className="flex items-center justify-between">
                <Label className="text-sm">Assignment Alerts</Label>
                <Switch checked={prefs.assignmentAlerts} onCheckedChange={() => togglePref('assignmentAlerts')} disabled={saving} />
              </div>
              <div className="flex items-center justify-between">
                <Label className="text-sm">Exam Alerts</Label>
                <Switch checked={prefs.examAlerts} onCheckedChange={() => togglePref('examAlerts')} disabled={saving} />
              </div>
              <div className="flex items-center justify-between">
                <Label className="text-sm">Attendance Alerts</Label>
                <Switch checked={prefs.attendanceAlerts} onCheckedChange={() => togglePref('attendanceAlerts')} disabled={saving} />
              </div>
              <div className="flex items-center justify-between">
                <Label className="text-sm">General Announcements</Label>
                <Switch checked={prefs.generalAnnouncements} onCheckedChange={() => togglePref('generalAnnouncements')} disabled={saving} />
              </div>
              <div className="pt-2">
                <Button size="sm" variant="outline" onClick={handlePushSubscribe}>Request Push Permission</Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Storage & Connectivity</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Smartphone className="h-4 w-4" />
                <span className="text-sm">PWA Installed</span>
              </div>
              <Badge variant="outline">{window.matchMedia('(display-mode: standalone)').matches ? 'Yes' : 'No'}</Badge>
            </div>
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                <HardDrive className="h-4 w-4" />
                <span className="text-sm">Online Status</span>
              </div>
              <Badge className={online ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}>{online ? 'Online' : 'Offline'}</Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Application Information</CardTitle></CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-2">
            <div><p className="text-sm font-medium">Name</p><p className="text-sm text-muted-foreground">KES LMS</p></div>
            <div><p className="text-sm font-medium">Version</p><p className="text-sm text-muted-foreground">1.0.0</p></div>
            <div><p className="text-sm font-medium">Browser</p><p className="text-sm text-muted-foreground">{navigator.userAgent.split('/')[0]}</p></div>
            <div><p className="text-sm font-medium">Platform</p><p className="text-sm text-muted-foreground">{navigator.platform}</p></div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
