import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Loader2, Eye, EyeOff } from 'lucide-react';

const API = '/api/v1/system';

export default function EnvironmentInfoPage() {
  const [env, setEnv] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [showSecrets, setShowSecrets] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API}/environment?secrets=${showSecrets}`, { credentials: 'include' });
        if (res.ok) { const json = await res.json(); setEnv(json.data || {}); }
      } catch { /* noop */ } finally { setLoading(false); }
    })();
  }, [showSecrets]);

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Environment Information</h1>
        <Button variant="outline" size="sm" onClick={() => setShowSecrets(!showSecrets)}>
          {showSecrets ? <EyeOff className="h-4 w-4 mr-2" /> : <Eye className="h-4 w-4 mr-2" />}
          {showSecrets ? 'Hide Secrets' : 'Show Secrets'}
        </Button>
      </div>

      {showSecrets && (
        <Card className="border-yellow-200 bg-yellow-50">
          <CardContent className="p-3 text-sm text-yellow-800">
            Warning: Showing sensitive environment variables. Do not share this screen.
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle className="text-base">Environment Variables</CardTitle></CardHeader>
        <CardContent className="p-0">
          <div className="divide-y">
            {Object.entries(env).length === 0 ? (
              <p className="text-center py-8 text-muted-foreground">No environment variables loaded</p>
            ) : (
              Object.entries(env).sort(([a], [b]) => a.localeCompare(b)).map(([key, value]) => (
                <div key={key} className="flex items-center gap-4 p-3 px-4">
                  <code className="text-xs font-mono min-w-[200px]">{key}</code>
                  <code className="text-xs font-mono text-muted-foreground break-all flex-1">
                    {value === '***' ? <Badge variant="outline" className="text-xs">***</Badge> : value || <span className="italic text-gray-400">empty</span>}
                  </code>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
