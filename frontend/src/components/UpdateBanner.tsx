import { useUpdateAvailable } from '../pwa/registerSW';
import { Button } from './ui/button';
import { RefreshCw } from 'lucide-react';

import { useState } from 'react';

export default function UpdateBanner() {
  const { available, applyUpdate } = useUpdateAvailable();
  const [dismissed, setDismissed] = useState(false);

  if (!available || dismissed) return null;

  return (
    <div className="flex items-center justify-between gap-4 border-b border-brass/40 bg-primary px-4 py-2.5 text-primary-foreground">
      <div className="flex items-center gap-2.5 text-[13px]">
        <RefreshCw className="h-3.5 w-3.5 shrink-0 text-brass-300" />
        <span>A new version of KES LMS is available.</span>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <Button size="sm" variant="secondary" onClick={applyUpdate}>
          Update
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="text-primary-foreground/85 hover:bg-primary-foreground/15 hover:text-primary-foreground"
          onClick={() => setDismissed(true)}
        >
          Dismiss
        </Button>
      </div>
    </div>
  );
}
