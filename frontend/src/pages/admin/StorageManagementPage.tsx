import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Loader2, Folder, HardDrive } from 'lucide-react';

const API = '/api/v1/system';

export default function StorageManagementPage() {
  const [storage, setStorage] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API}/storage`, { credentials: 'include' });
        if (res.ok) { const json = await res.json(); setStorage(json.data || []); }
      } catch { /* noop */ } finally { setLoading(false); }
    })();
  }, []);

  function formatSize(bytes: number) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  }

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Storage Management</h1>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {storage.map((dir: any) => (
          <Card key={dir.name}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium capitalize">{dir.name}</CardTitle>
              {dir.exists ? <Folder className="h-4 w-4 text-blue-500" /> : <HardDrive className="h-4 w-4 text-gray-400" />}
            </CardHeader>
            <CardContent>
              <Badge className={dir.exists ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}>
                {dir.exists ? 'Available' : 'Not Found'}
              </Badge>
              <p className="text-xs text-muted-foreground mt-2 font-mono truncate">{dir.path}</p>
              {dir.exists && <p className="text-xs text-muted-foreground mt-1">Size: {formatSize(dir.size)}</p>}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
