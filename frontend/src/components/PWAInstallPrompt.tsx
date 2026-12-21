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
const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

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
    const handleManualOpen = () => {
      setOpen(true);
    };
    window.addEventListener('appinstalled', handleAppInstalled);
    window.addEventListener(OPEN_PWA_INSTALL_EVENT, handleManualOpen);
    return () => {
      window.removeEventListener('appinstalled', handleAppInstalled);
      window.removeEventListener(OPEN_PWA_INSTALL_EVENT, handleManualOpen);
    };
  }, []);

  // Gentle auto-popup for first-time visitors (unless already installed or snoozed)
  useEffect(() => {
    if (platform.isStandalone) return;
    try {
      const dismissedAt = Number(localStorage.getItem(DISMISS_KEY) || '0');
      if (dismissedAt && Date.now() - dismissedAt < SNOOZE_MS) return;
    } catch {
      // ignore storage errors
    }
    const timer = window.setTimeout(() => {
      setOpen(true);
    }, 10000);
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
      className="fixed inset-0 z-[60] flex items-end justify-center bg-[#0E1F3D]/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) handleDismiss();
      }}
    >
      <div className="animate-fade-up relative max-h-[calc(100dvh-2rem)] w-full overflow-y-auto rounded-t-2xl border border-[#E4E2DC] bg-white pb-[env(safe-area-inset-bottom)] shadow-2xl sm:max-w-[440px] sm:rounded-2xl sm:pb-0">
        {/* Top Navy + Gold editorial header band */}
        <div className="relative bg-[#0E1F3D] px-6 pb-6 pt-7 text-white">
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Close install dialog"
            className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white/80 transition-colors hover:bg-white/15 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-4">
            <div className="rounded-2xl bg-white/10 p-1.5 ring-1 ring-[#D4AF5A]/45">
              <BrandLogoMark className="h-12 w-12" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#E5C97B]">
                Campus Web App
              </p>
              <h2
                id="pwa-install-title"
                className="mt-0.5 font-serif text-[22px] font-medium leading-tight text-white"
              >
                Install KES LMS
              </h2>
              <p className="mt-0.5 text-xs text-white/75">
                K.E.S. Shroff College · Mobile &amp; Desktop
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-5 p-6">
          {installedNow || platform.isStandalone ? (
            <div className="flex flex-col items-center gap-3 py-4 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#0D7A5F]/10 text-[#0D7A5F]">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <p className="font-serif text-lg font-medium text-[#0E1F3D]">
                  App installed
                </p>
                <p className="text-sm text-[#5E6573]">
                  KES LMS is ready to launch directly from your home screen or dock.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="mt-2 inline-flex h-10 w-full items-center justify-center rounded-lg bg-[#0E1F3D] px-5 text-sm font-medium text-white transition-colors hover:bg-[#17305C]"
              >
                Continue
              </button>
            </div>
          ) : (
            <>
              <p className="text-sm leading-relaxed text-[#4B5563]">
                Add KES LMS to your device for a focused, full-screen academic experience—no app store required.
              </p>

              <ul className="space-y-2.5">
                {[
                  { icon: Zap, title: 'Instant launch', desc: 'Open directly from your home screen or desktop dock' },
                  { icon: WifiOff, title: 'Offline ready', desc: 'Keep timetables and downloaded study materials handy' },
                  { icon: Bell, title: 'Timely alerts', desc: 'Stay informed about live lectures and campus notices' },
                ].map((item) => (
                  <li key={item.title} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FAF9F6] text-[#0E1F3D] ring-1 ring-[#E4E2DC]">
                      <item.icon className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-[#0E1F3D]">{item.title}</p>
                      <p className="text-xs text-[#5E6573]">{item.desc}</p>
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
                    className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-[#0E1F3D] px-5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#17305C] disabled:opacity-60"
                  >
                    <Download className="h-4 w-4" />
                    <span>{installing ? 'Installing...' : 'Install App'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDismiss}
                    className="inline-flex h-11 items-center justify-center rounded-lg border border-[#E4E2DC] bg-white px-5 text-sm font-medium text-[#4B5563] transition-colors hover:bg-[#FAF9F6] hover:text-[#0E1F3D]"
                  >
                    Not now
                  </button>
                </div>
              ) : platform.isIOS ? (
                <div className="space-y-3 rounded-xl border border-[#E4E2DC] bg-[#FAF9F6] p-4">
                  <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-[#0E1F3D]">
                    <Smartphone className="h-3.5 w-3.5 text-[#1D4ED8]" />
                    <span>Install on iPhone or iPad</span>
                  </p>
                  <ol className="space-y-2 text-xs text-[#4B5563]">
                    <li className="flex items-center gap-2">
                      <Share className="h-3.5 w-3.5 shrink-0 text-[#1D4ED8]" />
                      <span>1. Tap the <strong>Share</strong> icon in Safari.</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <PlusSquare className="h-3.5 w-3.5 shrink-0 text-[#1D4ED8]" />
                      <span>2. Choose <strong>Add to Home Screen</strong> and tap Add.</span>
                    </li>
                  </ol>
                  <button
                    type="button"
                    onClick={handleDismiss}
                    className="mt-1 inline-flex h-9 w-full items-center justify-center rounded-lg bg-[#0E1F3D] text-xs font-medium text-white transition-colors hover:bg-[#17305C]"
                  >
                    Got it
                  </button>
                </div>
              ) : (
                <div className="space-y-3 rounded-xl border border-[#E4E2DC] bg-[#FAF9F6] p-4">
                  <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-[#0E1F3D]">
                    <Smartphone className="h-3.5 w-3.5 text-[#1D4ED8]" />
                    <span>Quick install from your browser</span>
                  </p>
                  <p className="flex items-start gap-2 text-xs leading-relaxed text-[#4B5563]">
                    <MoreVertical className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1D4ED8]" />
                    <span>
                      {platform.isAndroid
                        ? 'Open your browser menu (⋮) and tap “Install app” or “Add to Home screen”.'
                        : 'Click the install icon in your address bar (Chrome / Edge) or open browser menu → “Install KES LMS”.'}
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={handleDismiss}
                    className="inline-flex h-9 w-full items-center justify-center rounded-lg bg-[#0E1F3D] text-xs font-medium text-white transition-colors hover:bg-[#17305C]"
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
