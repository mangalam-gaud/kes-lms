import { useState, useEffect, useCallback } from 'react';
import {
  X,
  Download,
  Smartphone,
  WifiOff,
  Bell,
  Zap,
  Share,
  PlusSquare,
  MoreVertical,
  CheckCircle2,
} from 'lucide-react';
import { useInstallPrompt } from '../pwa/registerSW';
import { BrandLogoMark } from './common/BrandLogo';

const DISMISS_KEY = 'kes_pwa_install_dismissed_at';
const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000;

export const OPEN_PWA_INSTALL_EVENT = 'kes:open-pwa-install';

export function openPWAInstallModal() {
  window.dispatchEvent(new Event(OPEN_PWA_INSTALL_EVENT));
}

function detectPlatform() {
  if (typeof window === 'undefined') {
    return { isStandalone: false, isIOS: false, isAndroid: false };
  }
  const ua = window.navigator.userAgent.toLowerCase();
  const isIOS = /iphone|ipad|ipod/.test(ua);
  const isAndroid = /android/.test(ua);
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;
  return { isStandalone, isIOS, isAndroid };
}

export default function PWAInstallPrompt() {
  const { available, install } = useInstallPrompt();
  const [open, setOpen] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [installedNow, setInstalledNow] = useState(false);
  const [platform, setPlatform] = useState(() => detectPlatform());

  useEffect(() => {
    setPlatform(detectPlatform());
    const handleAppInstalled = () => {
      setInstalledNow(true);
      setPlatform((prev) => ({ ...prev, isStandalone: true }));
    };
    const handleManualOpen = () => setOpen(true);
    window.addEventListener('appinstalled', handleAppInstalled);
    window.addEventListener(OPEN_PWA_INSTALL_EVENT, handleManualOpen);
    return () => {
      window.removeEventListener('appinstalled', handleAppInstalled);
      window.removeEventListener(OPEN_PWA_INSTALL_EVENT, handleManualOpen);
    };
  }, []);

  useEffect(() => {
    if (platform.isStandalone) return;
    try {
      const dismissedAt = Number(localStorage.getItem(DISMISS_KEY) || '0');
      if (dismissedAt && Date.now() - dismissedAt < SNOOZE_MS) return;
    } catch {
      // ignore storage errors
    }
    const timer = window.setTimeout(() => setOpen(true), 12000);
    return () => window.clearTimeout(timer);
  }, [platform.isStandalone]);

  const handleDismiss = useCallback(() => {
    setOpen(false);
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleDismiss();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, handleDismiss]);

  const handleInstallClick = async () => {
    if (!available) return;
    setInstalling(true);
    try {
      await install();
      setInstalledNow(true);
      window.setTimeout(() => setOpen(false), 1200);
    } finally {
      setInstalling(false);
    }
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-install-title"
      className="fixed inset-0 z-[60] flex items-end justify-center bg-[#0d1210]/70 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) handleDismiss();
      }}
    >
      <div className="animate-fade-up relative max-h-[calc(100dvh-2rem)] w-full overflow-y-auto rounded-t-sm border border-foreground/15 bg-card pb-[env(safe-area-inset-bottom)] shadow-[0_24px_60px_-20px_rgba(13,20,16,0.45)] sm:max-w-[430px] sm:rounded-sm sm:pb-0">
        <div className="relative border-b border-brass/35 bg-pine-900 px-6 py-5 text-linen-100">
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Close install dialog"
            className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-sm border border-linen-100/20 text-linen-100/80 transition-colors hover:bg-linen-100/10 hover:text-linen-100"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-3.5">
            <BrandLogoMark variant="light" className="h-11 w-11" />
            <div>
              <h2
                id="pwa-install-title"
                className="font-display text-[19px] font-semibold leading-tight tracking-[-0.02em] text-linen-50"
              >
                Install KES Shroff LMS
              </h2>
              <p className="editorial-kicker mt-1 text-brass-300">
                Mobile &amp; desktop web app
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-5 p-6">
          {installedNow || platform.isStandalone ? (
            <div className="flex flex-col items-center gap-3 py-4 text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-sm border border-primary/25 bg-primary-soft text-primary">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <p className="font-display text-lg font-medium text-foreground">App installed</p>
                <p className="text-sm text-muted-foreground">
                  Launch KES Shroff directly from your home screen or dock.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="mt-2 inline-flex h-10 w-full items-center justify-center rounded-sm border border-primary bg-primary px-5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
              >
                Continue
              </button>
            </div>
          ) : (
            <>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Add the portal to your device for full-screen access and cached schedules without an app store.
              </p>

              <ul className="divide-y divide-border border-y border-border">
                {[
                  { icon: Zap, title: 'Direct launch', desc: 'Open straight from your home screen or dock' },
                  { icon: WifiOff, title: 'Offline ready', desc: 'Keep timetables and downloaded notes handy' },
                  { icon: Bell, title: 'Campus alerts', desc: 'Stay informed about live lectures and notices' },
                ].map((item) => (
                  <li key={item.title} className="flex items-start gap-3 py-3">
                    <item.icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <div>
                      <p className="text-[13.5px] font-medium text-foreground">{item.title}</p>
                      <p className="text-xs text-muted-foreground">{item.desc}</p>
                    </div>
                  </li>
                ))}
              </ul>

              {available ? (
                <div className="flex flex-col gap-2 pt-1 sm:flex-row-reverse">
                  <button
                    type="button"
                    disabled={installing}
                    onClick={() => void handleInstallClick()}
                    className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-sm border border-primary bg-primary px-5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
                  >
                    <Download className="h-4 w-4" />
                    <span>{installing ? 'Installing...' : 'Install app'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDismiss}
                    className="inline-flex h-10 items-center justify-center rounded-sm border border-border bg-card px-5 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                  >
                    Not now
                  </button>
                </div>
              ) : platform.isIOS ? (
                <div className="space-y-3 rounded-sm border border-border bg-secondary/50 p-4">
                  <p className="flex items-center gap-2 text-xs font-medium text-foreground">
                    <Smartphone className="h-3.5 w-3.5 text-primary" />
                    <span>Install on iPhone or iPad</span>
                  </p>
                  <ol className="space-y-2 text-xs text-muted-foreground">
                    <li className="flex items-center gap-2">
                      <Share className="h-3.5 w-3.5 shrink-0 text-primary" />
                      <span>1. Tap <strong className="text-foreground">Share</strong> in Safari.</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <PlusSquare className="h-3.5 w-3.5 shrink-0 text-primary" />
                      <span>2. Choose <strong className="text-foreground">Add to Home Screen</strong>.</span>
                    </li>
                  </ol>
                  <button
                    type="button"
                    onClick={handleDismiss}
                    className="inline-flex h-9 w-full items-center justify-center rounded-sm border border-primary bg-primary text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
                  >
                    Got it
                  </button>
                </div>
              ) : (
                <div className="space-y-3 rounded-sm border border-border bg-secondary/50 p-4">
                  <p className="flex items-center gap-2 text-xs font-medium text-foreground">
                    <Smartphone className="h-3.5 w-3.5 text-primary" />
                    <span>Install from your browser</span>
                  </p>
                  <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
                    <MoreVertical className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                    <span>
                      {platform.isAndroid
                        ? 'Open your browser menu (⋮) and tap “Install app” or “Add to Home screen”.'
                        : 'Click the install icon in your address bar (Chrome or Edge) or choose “Install KES Shroff” from the menu.'}
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={handleDismiss}
                    className="inline-flex h-9 w-full items-center justify-center rounded-sm border border-primary bg-primary text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
                  >
                    Got it
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
