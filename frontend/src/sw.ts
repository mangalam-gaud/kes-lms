/// <reference lib="webworker" />
import { clientsClaim } from 'workbox-core';
import { precacheAndRoute } from 'workbox-precaching';
import { registerRoute } from 'workbox-routing';
import { NetworkFirst, CacheFirst, StaleWhileRevalidate } from 'workbox-strategies';

declare const self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: Array<string | { url: string; revision?: string | null }>;
};

self.skipWaiting();
clientsClaim();

precacheAndRoute(self.__WB_MANIFEST);

registerRoute(
  /\/api\/.*/,
  new NetworkFirst({ cacheName: 'api-cache', networkTimeoutSeconds: 5 }),
);

registerRoute(
  /\.(?:js|css)$/,
  new CacheFirst({ cacheName: 'static-assets' }),
);

registerRoute(
  /\.(?:png|jpg|jpeg|svg|gif|webp|ico)$/,
  new StaleWhileRevalidate({ cacheName: 'images' }),
);

registerRoute(
  /\.(?:pdf|doc|docx|ppt|pptx|xls|xlsx|txt|csv)$/,
  new CacheFirst({ cacheName: 'documents' }),
);

self.addEventListener('push', (event: PushEvent) => {
  const data = event.data?.json() ?? {};
  self.registration.showNotification(data.title || 'KES LMS', {
    body: data.body || '',
    icon: '/icons/icon-192x192.png',
    badge: '/icons/icon-192x192.png',
    data: data.url ? { url: data.url } : undefined,
  });
});

self.addEventListener('notificationclick', (event: NotificationEvent) => {
  event.notification.close();
  if (event.notification.data?.url) {
    event.waitUntil(self.clients.openWindow(event.notification.data.url));
  }
});

self.addEventListener('sync', ((event: any) => {
  if (event.tag === 'sync-events') {
    event.waitUntil(syncPendingEvents());
  }
}) as EventListener);

async function syncPendingEvents() {
  try {
    const cache = await caches.open('pending-events');
    const requests = await cache.keys();
    for (const request of requests) {
      try {
        await fetch(request);
        await cache.delete(request);
      } catch {
        // will retry on next sync
      }
    }
  } catch {
    // offline
  }
}
