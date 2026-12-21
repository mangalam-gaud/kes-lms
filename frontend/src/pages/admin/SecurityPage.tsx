import { useGetDevicesQuery, useRemoveDeviceMutation, useGetSessionsQuery, useRevokeSessionMutation } from '../../features/auth/api/authApi';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';

export default function SecurityPage() {
  const { data: devices, isLoading: devicesLoading } = useGetDevicesQuery();
  const { data: sessions, isLoading: sessionsLoading } = useGetSessionsQuery();
  const [removeDevice] = useRemoveDeviceMutation();
  const [revokeSession] = useRevokeSessionMutation();

  const handleRemoveDevice = async (deviceId: string) => {
    try {
      await removeDevice(deviceId).unwrap();
      toast.success('Device removed');
    } catch {
      toast.error('Failed to remove device');
    }
  };

  const handleRevokeSession = async (sessionId: string) => {
    try {
      await revokeSession(sessionId).unwrap();
      toast.success('Session signed out');
    } catch {
      toast.error('Failed to sign out session');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-medium tracking-tight text-foreground">
          Access & Sessions
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your active sessions and trusted devices. Switch accounts by signing out first.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-medium">Active Sessions</CardTitle>
          <CardDescription>Review browsers signed in to this account</CardDescription>
        </CardHeader>
        <CardContent>
          {sessionsLoading ? (
            <p className="text-sm text-muted-foreground">Loading sessions...</p>
          ) : sessions && sessions.length > 0 ? (
            <div className="divide-y divide-border">
              {sessions.map((s) => (
                <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0">
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="truncate font-medium text-foreground">
                      {s.userAgent ? s.userAgent.split(' ')[0] : 'Browser session'}
                    </p>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      Signed in {new Date(s.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <Button className="shrink-0" variant="outline" size="sm" onClick={() => handleRevokeSession(s.id)}>
                    Sign out
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No additional active sessions.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-medium">Trusted Devices</CardTitle>
          <CardDescription>Devices remembered for this account</CardDescription>
        </CardHeader>
        <CardContent>
          {devicesLoading ? (
            <p className="text-sm text-muted-foreground">Loading devices...</p>
          ) : devices && devices.length > 0 ? (
            <div className="divide-y divide-border">
              {devices.map((d) => (
                <div key={d.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0">
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="truncate font-medium text-foreground">
                      {d.deviceName || 'Recognized device'}
                    </p>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {[d.browser, d.operatingSystem].filter(Boolean).join(' · ') || 'Web browser'} · Last used{' '}
                      {new Date(d.lastUsedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <Button className="shrink-0" variant="outline" size="sm" onClick={() => handleRemoveDevice(d.id)}>
                    Remove
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No remembered devices.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex items-start gap-3 p-5">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#00b090]" />
          <div className="space-y-1">
            <p className="text-sm font-medium text-foreground">Strict role protection active</p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Detailed security logs and network records are hidden from the portal interface and managed privately by campus IT.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
