import { useState, useEffect, useCallback } from 'react';

let deferredPrompt: any = null;
let installListeners: Array<(available: boolean) => void> = [];

export function useInstallPrompt() {
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      deferredPrompt = e;
      setAvailable(true);
    };
    window.addEventListener('beforeinstallprompt', handler);
    installListeners.push(setAvailable);
    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
      installListeners = installListeners.filter(l => l !== setAvailable);
    };
  }, []);

  const install = useCallback(async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const result = await deferredPrompt.userChoice;
    deferredPrompt = null;
    setAvailable(false);
    if (result.outcome === 'accepted') {
      try {
        await fetch('/api/v1/pwa/events', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ eventType: 'APP_INSTALLED' }),
        });
      } catch { /* noop */ }
    }
  }, []);

  return { available, install };
}

let updateCallback: (() => void) | null = null;

export function useUpdateAvailable() {
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    const handler = () => {
      setAvailable(true);
      updateCallback = () => {
        window.location.reload();
      };
    };
    const handleControllerChange = () => {
      setAvailable(true);
    };
    if (navigator.serviceWorker) {
      navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);
    }
    if ((window as any).__SW_UPDATE_AVAILABLE__) {
      setAvailable(true);
    }
    (window as any).__SW_UPDATE_HANDLER__ = handler;
    return () => {
      if (navigator.serviceWorker) {
        navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
      }
    };
  }, []);

  const applyUpdate = useCallback(() => {
    if (updateCallback) updateCallback();
    else window.location.reload();
  }, []);

  return { available, applyUpdate };
}

export function useOnlineStatus() {
  const [online, setOnline] = useState(navigator.onLine);

  useEffect(() => {
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  return online;
}

export async function subscribePushNotifications(endpoint: string, p256dh: string, auth: string) {
  const csrf = getCsrfToken();
  const res = await fetch('/api/v1/pwa/subscribe', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(csrf ? { 'X-CSRF-Token': csrf } : {}) },
    body: JSON.stringify({ endpoint, p256dh, auth, userAgent: navigator.userAgent }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || 'Failed to subscribe');
  return json.data;
}

export async function unsubscribePushNotifications(endpoint: string) {
  const csrf = getCsrfToken();
  const res = await fetch('/api/v1/pwa/unsubscribe', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(csrf ? { 'X-CSRF-Token': csrf } : {}) },
    body: JSON.stringify({ endpoint }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || 'Failed to unsubscribe');
  return json.data;
}

function getCsrfToken() {
  const match = document.cookie.match(/(?:^|;\s*)csrf-token=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : undefined;
}

export async function getVapidKey(): Promise<string> {
  const res = await fetch('/api/v1/pwa/vapid-key');
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || 'Failed to get VAPID key');
  return json.data.publicKey;
}

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const output = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    output[i] = rawData.charCodeAt(i);
  }
  return output;
}

export async function createPushSubscription(): Promise<PushSubscriptionJSON | null> {
  try {
    const registration = await navigator.serviceWorker.ready;
    const vapidKey = await getVapidKey();
    const subscription = await registration.pushManager.subscribe({
      applicationServerKey: urlBase64ToUint8Array(vapidKey) as any,
      userVisibleOnly: true,
    });
    return subscription.toJSON();
  } catch {
    return null;
  }
}

