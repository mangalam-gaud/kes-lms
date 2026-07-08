import { useInstallPrompt } from '../pwa/registerSW';
import { Button } from './ui/button';
import { Download } from 'lucide-react';

export default function PWAInstallPrompt() {
  const { available, install } = useInstallPrompt();

  if (!available) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 bg-card border rounded-lg shadow-lg p-4 max-w-sm animate-in slide-in-from-bottom-4">
      <div className="flex items-start gap-3">
        <div className="shrink-0">
          <Download className="h-6 w-6 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-sm">Install KES LMS</h3>
          <p className="text-xs text-muted-foreground mt-1">Install the app for a better experience with offline access.</p>
          <div className="flex gap-2 mt-3">
            <Button size="sm" onClick={install}>Install</Button>
            <Button size="sm" variant="outline" onClick={() => {
              const el = document.querySelector('[data-install-prompt]') as HTMLElement | null;
              if (el) el.style.display = 'none';
            }}>Not now</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
