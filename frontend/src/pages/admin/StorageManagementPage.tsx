import { useState, useEffect } from 'react';
import { Card, CardContent } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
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

  const totalBytes = storage.reduce((sum, d) => sum + (d.exists ? d.size : 0), 0);
  const readyCount = storage.filter((d) => d.exists).length;

  return (
    <div className="space-y-6">
      <div className="border-b border-foreground/15 pb-5 space-y-1.5">
        <p className="editorial-kicker text-brass flex items-center gap-2">
          <span className="inline-block h-px w-5 bg-brass" aria-hidden="true" />
          <span>Infrastructure · Media vault</span>
        </p>
        <h1 className="font-display text-[30px] font-medium leading-[1.1] tracking-[-0.025em] text-foreground sm:text-[34px]">
          File storage overview
        </h1>
        <p className="text-[13.5px] text-muted-foreground">
          High-level availability and usage across campus media folders.
        </p>
      </div>

      {storage.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-border pb-4 text-[12.5px]">
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Volumes</span>
            <span className="font-mono font-medium tabular-nums text-foreground">{storage.length}</span>
          </div>
          <span className="hidden h-3 w-px bg-border sm:inline-block" aria-hidden="true" />
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Available</span>
            <span className="font-mono font-medium tabular-nums text-pine-600 dark:text-pine-300">{readyCount}</span>
          </div>
          <span className="hidden h-3 w-px bg-border sm:inline-block" aria-hidden="true" />
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Total allocated</span>
            <span className="font-mono font-medium tabular-nums text-foreground">{formatSize(totalBytes)}</span>
          </div>
        </div>
      )}

      {storage.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center font-mono text-[12px] text-muted-foreground">
            Storage summary is currently managed externally.
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="divide-y divide-border">
            {storage.map((dir) => (
              <div
                key={dir.name}
                className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-secondary/40"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {dir.exists ? (
                    <Folder className="h-4 w-4 shrink-0 text-pine-600 dark:text-pine-300" />
                  ) : (
                    <HardDrive className="h-4 w-4 shrink-0 text-muted-foreground" />
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-medium capitalize text-foreground">
                      {dir.name.replace(/[-_]/g, ' ')}
                    </p>
                    <p className="font-mono text-[11px] tabular-nums text-muted-foreground">
                      {dir.exists ? `${formatSize(dir.size)} used` : 'Unavailable'}
                    </p>
                  </div>
                </div>
                <Badge variant={dir.exists ? 'success' : 'secondary'} className="shrink-0">
                  {dir.exists ? 'Ready' : 'Inactive'}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
