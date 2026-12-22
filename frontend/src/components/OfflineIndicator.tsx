import { useOnlineStatus } from '../pwa/registerSW';
import { Wifi, WifiOff } from 'lucide-react';

import { useState, useEffect, useRef } from 'react';

export default function OfflineIndicator() {
  const online = useOnlineStatus();
  const [showOnline, setShowOnline] = useState(false);
  const wasOffline = useRef(!online);

  useEffect(() => {
    if (online && wasOffline.current) {
      setShowOnline(true);
      const timer = setTimeout(() => setShowOnline(false), 3000);
      wasOffline.current = false;
      return () => clearTimeout(timer);
    }
    if (!online) wasOffline.current = true;
  }, [online]);

  return (
    <div className="fixed top-0 left-0 right-0 z-[100] pointer-events-none">
      {!online && (
        <div className="pointer-events-auto flex items-center justify-center gap-2 bg-destructive px-3 py-2 text-center text-xs text-destructive-foreground sm:px-4 sm:text-sm">
          <WifiOff className="h-4 w-4 shrink-0" />
          <span>You are offline. Some features may be unavailable.</span>
        </div>
      )}
      {online && showOnline && (
        <div className="pointer-events-auto flex items-center justify-center gap-1.5 bg-pine-700 px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-[#F6F2EA] animate-in slide-in-from-top">
          <Wifi className="h-3 w-3" />
          <span>Back online</span>
        </div>
      )}
    </div>
  );
}
