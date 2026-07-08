import { useUpdateAvailable } from '../pwa/registerSW';
import { Button } from './ui/button';
import { RefreshCw } from 'lucide-react';

import { useState } from 'react';

export default function UpdateBanner() {
  const { available, applyUpdate } = useUpdateAvailable();
  const [dismissed, setDismissed] = useState(false);

  if (!available || dismissed) return null;

  return (
    <div className="bg-primary text-primary-foreground px-4 py-3 flex items-center justify-between gap-4">
      <div className="flex items-center gap-2 text-sm">
        <RefreshCw className="h-4 w-4 shrink-0" />
        <span>A new version of KES LMS is available.</span>
      </div>
      <div className="flex gap-2 shrink-0">
        <Button size="sm" variant="secondary" onClick={applyUpdate}>Update</Button>
        <Button size="sm" variant="ghost" className="text-primary-foreground hover:bg-primary-foreground/20" onClick={() => setDismissed(true)}>
          Dismiss
        </Button>
      </div>
    </div>
  );
}
