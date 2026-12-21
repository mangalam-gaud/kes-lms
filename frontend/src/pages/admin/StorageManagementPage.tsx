import { useState, useEffect } from 'react';
import { Card, CardContent } from '../../components/ui/card';
import { Loader2, Folder, HardDrive } from 'lucide-react';

const API = '/api/v1/system';

interface StorageDir {
  name: string;
  exists: boolean;
  size: number;
}

export default function StorageManagementPage() {
  const [storage, setStorage] = useState<StorageDir[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API}/storage`, { credentials: 'include' });
        if (res.ok) {
          const json = await res.json();
          setStorage(json.data || []);
        }
      } catch {
        // ignore network errors
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  function formatSize(bytes: number) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  }

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-7 w-7 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-medium tracking-tight text-foreground">
          File Storage Overview
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          High-level availability and usage across campus media folders.
        </p>
      </div>

      {storage.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            Storage summary is currently managed externally.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {storage.map((dir) => (
            <Card key={dir.name}>
              <CardContent className="flex items-start justify-between gap-4 p-5">
                <div className="space-y-1">
                  <p className="text-sm font-medium capitalize text-foreground">
                    {dir.name.replace(/[-_]/g, ' ')}
                  </p>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {dir.exists ? `${formatSize(dir.size)} used` : 'Unavailable'}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {dir.exists ? (
                    <Folder className="h-4 w-4 text-[#00b090]" />
                  ) : (
                    <HardDrive className="h-4 w-4 text-muted-foreground" />
                  )}
                  <span
                    className={
                      dir.exists
                        ? 'text-xs font-medium text-[#00d6ae]'
                        : 'text-xs font-medium text-muted-foreground'
                    }
                  >
                    {dir.exists ? 'Ready' : 'Inactive'}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
