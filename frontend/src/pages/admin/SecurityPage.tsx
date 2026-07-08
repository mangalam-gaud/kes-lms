import { useState } from 'react';
import { useGetAllSecurityLogsQuery, useGetDevicesQuery, useRemoveDeviceMutation, useGetSessionsQuery, useRevokeSessionMutation } from '../../features/auth/api/authApi';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import toast from 'react-hot-toast';

export default function SecurityPage() {
  const [logPage, setLogPage] = useState(1);
  const { data: logsData, isLoading: logsLoading } = useGetAllSecurityLogsQuery({ page: logPage, limit: 20 });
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
      toast.success('Session revoked');
    } catch {
      toast.error('Failed to revoke session');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Security</h1>

      <Card>
        <CardHeader>
          <CardTitle>Active Sessions</CardTitle>
          <CardDescription>Manage active user sessions</CardDescription>
        </CardHeader>
        <CardContent>
          {sessionsLoading ? (
            <p className="text-sm text-muted-foreground">Loading sessions...</p>
          ) : sessions && sessions.length > 0 ? (
            <div className="space-y-2">
              {sessions.map((s) => (
                <div key={s.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="text-sm">
                    <p className="font-medium">{s.userAgent || 'Unknown device'}</p>
                    <p className="text-xs text-muted-foreground">{s.ipAddress} &middot; {new Date(s.createdAt).toLocaleDateString()}</p>
                  </div>
                  <Button variant="destructive" size="sm" onClick={() => handleRevokeSession(s.id)}>
                    Revoke
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No active sessions</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Devices</CardTitle>
          <CardDescription>Manage remembered devices</CardDescription>
        </CardHeader>
        <CardContent>
          {devicesLoading ? (
            <p className="text-sm text-muted-foreground">Loading devices...</p>
          ) : devices && devices.length > 0 ? (
            <div className="space-y-2">
              {devices.map((d) => (
                <div key={d.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="text-sm">
                    <p className="font-medium">{d.deviceName || 'Unknown device'}</p>
                    <p className="text-xs text-muted-foreground">
                      {d.browser || ''} {d.operatingSystem || ''} &middot; Last used {new Date(d.lastUsedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <Button variant="destructive" size="sm" onClick={() => handleRemoveDevice(d.id)}>
                    Remove
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No remembered devices</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Security Logs</CardTitle>
          <CardDescription>Recent security events</CardDescription>
        </CardHeader>
        <CardContent>
          {logsLoading ? (
            <p className="text-sm text-muted-foreground">Loading logs...</p>
          ) : logsData && logsData.logs.length > 0 ? (
            <div className="space-y-1">
              {logsData.logs.map((log) => (
                <div key={log.id} className="flex items-start gap-4 p-2 text-sm border-b last:border-0">
                  <span className="px-2 py-0.5 rounded text-xs font-medium bg-primary/10 text-primary whitespace-nowrap">
                    {log.eventType}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="truncate">{log.description || log.eventType}</p>
                    <p className="text-xs text-muted-foreground">
                      {log.username && <span>{log.username} &middot; </span>}
                      {log.ipAddress} &middot; {new Date(log.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
              {logsData.total > 20 && (
                <div className="flex justify-center gap-2 pt-2">
                  <Button variant="outline" size="sm" disabled={logPage <= 1} onClick={() => setLogPage((p) => p - 1)}>
                    Previous
                  </Button>
                  <Button variant="outline" size="sm" disabled={logPage * 20 >= logsData.total} onClick={() => setLogPage((p) => p + 1)}>
                    Next
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No security logs</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
