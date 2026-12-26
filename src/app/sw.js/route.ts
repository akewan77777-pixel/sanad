import { BRAND } from '../../lib/brand';

/**
 * The service worker, served per brand.
 *
 * Its cache names carry the brand, so a KEWEX install and a سند install on the
 * same device never read each other's cached pages - and the old 'kewex-push-v1'
 * name that survived the rename is gone with the rest.
 */
const SOURCE = String.raw`/* سند service worker: static assets cached, navigations network-first. */
const BUILD = '2026-12-26-1';
const CACHE = '__PREFIX__-static-' + BUILD;
const PDF_CACHE = '__PREFIX__-pdf-v1';
const PAGE_CACHE = '__PREFIX__-pages-' + BUILD;
const PAGE_LIMIT = 30;
const STATIC = /\/_next\/static\/|\/fonts\/|\/icons\/|\/pdf\.min\.js$|\/pdf\.worker\.min\.js$|\.woff2?$|\.png$|\.svg$/;

const PRECACHE = [
  '/manifest-v3.webmanifest',
  '/icons/icon-192-v7.png',
  '/icons/icon-512-v7.png',
  '/icons/favicon-v7.png',
  '/pdf.min.js',
  '/pdf.worker.min.js',
  '/fonts/thmanyahserifdisplay-Bold.woff2',
  '/fonts/thmanyahseriftext-Regular.woff2',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(PRECACHE).catch(() => null)),
  );
  self.skipWaiting();
});

/* Kill switch: any older cache on this origin is dropped on activation. */
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      const keep = [CACHE, PDF_CACHE, PAGE_CACHE];
      await Promise.all(keys.filter((k) => !keep.includes(k)).map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (STATIC.test(url.pathname)) {
    // Network first so a new deploy is never masked by a stale cached bundle.
    event.respondWith(
      (async () => {
        try {
          const res = await fetch(req);
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        } catch {
          const hit = await caches.match(req);
          if (hit) return hit;
          throw new Error('offline');
        }
      })(),
    );
    return;
  }

  if (req.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const res = await fetch(req);
          // Keep the pages the student actually opened: without this the
          // fallback below never had anything to serve.
          if (res && res.status === 200 && res.type === 'basic') {
            const copy = res.clone();
            caches.open(PAGE_CACHE).then(async (cache) => {
              await cache.put(req, copy);
              const keys = await cache.keys();
              if (keys.length > PAGE_LIMIT) {
                for (const key of keys.slice(0, keys.length - PAGE_LIMIT)) await cache.delete(key);
              }
            }).catch(() => null);
          }
          return res;
        } catch {
          const hit = (await caches.match(req)) || (await caches.match(new Request(new URL(req.url).pathname)));
          if (hit) return hit;
          return new Response(
            '<!doctype html><html lang="ar" dir="rtl"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="background:#08080D;color:#EFEAF6;font-family:system-ui;display:grid;place-items:center;min-height:100svh;margin:0;text-align:center;padding:24px"><div><p style="font-size:20px;font-weight:800">مفيش نت دلوقتي</p><p style="opacity:.6;font-size:13px;line-height:2">الملفات اللي فتحتها قبل كده موجودة، والباقي هيرجع أول ما النت يرجع.</p></div></body></html>',
            { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } },
          );
        }
      })(),
    );
    return;
  }

  // A summary the student already opened stays readable without a network.
  if (url.pathname.indexOf('/api/materials/') === 0) {
    event.respondWith(
      (async () => {
        try {
          const res = await fetch(req);
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(PDF_CACHE).then((c) => c.put(req, copy));
          }
          return res;
        } catch {
          const hit = await caches.match(req);
          if (hit) return hit;
          return new Response('', { status: 503, statusText: 'offline' });
        }
      })(),
    );
  }
});

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'clear-pages') {
    event.waitUntil(caches.delete(PAGE_CACHE));
    return;
  }
  if (data.type !== 'cache-pdf' || typeof data.url !== 'string' || data.url.indexOf('/api/materials/') !== 0) return;
  event.waitUntil(
    (async () => {
      const cache = await caches.open(PDF_CACHE);
      if (await cache.match(data.url)) return;
      try {
        const res = await fetch(new Request(data.url, { credentials: 'same-origin' }));
        if (res && res.status === 200) await cache.put(data.url, res);
      } catch {}
    })(),
  );
});

/* ---------- real system notifications (web push) ---------- */
const PUSH_CACHE = '__PREFIX__-push-v1';

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    data = { title: '__BRAND__', body: event.data ? event.data.text() : '' };
  }
  const title = data.title || 'سند';
  const url = data.url || '/notifications';
  const options = {
    body: data.body || '',
    icon: '/icons/icon-192-v7.png',
    badge: '/icons/favicon-v7.png',
    dir: 'rtl',
    lang: 'ar',
    tag: data.tag || 'kewex',
    renotify: true,
    data: { url },
    vibrate: [40, 60, 40],
  };
  event.waitUntil(
    (async () => {
      await self.registration.showNotification(title, options);
      try {
        const cache = await caches.open(PUSH_CACHE);
        await cache.put(
          new Request('/__push/last'),
          new Response(JSON.stringify({ title, body: options.body, url, at: Date.now() }), {
            headers: { 'content-type': 'application/json' },
          }),
        );
      } catch (e) {
        /* the notification is what matters */
      }
    })(),
  );
});

/* The browser can rotate a subscription on its own (expiry, storage reset).
   Re-subscribe with the same key and hand the new endpoint to the server. */
self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const old = event.oldSubscription || (await self.registration.pushManager.getSubscription());
        const key = old && old.options && old.options.applicationServerKey;
        const fresh = await self.registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: key || undefined,
        });
        await fetch('/api/push/subscribe', {
          method: 'POST',
          credentials: 'include',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ subscription: fresh.toJSON() }),
        });
      } catch (e) {
        /* the app re-registers on the next open */
      }
    })(),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || '/notifications';
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of windows) {
        if ('focus' in client) {
          await client.focus();
          if ('navigate' in client) await client.navigate(target);
          return;
        }
      }
      await self.clients.openWindow(target);
    })(),
  );
});
`;

export function GET() {
  const body = SOURCE.replaceAll('__PREFIX__', BRAND.cachePrefix).replaceAll('__BRAND__', BRAND.name);
  return new Response(body, {
    headers: {
      'content-type': 'application/javascript; charset=utf-8',
      'cache-control': 'public, max-age=0, must-revalidate',
      'service-worker-allowed': '/',
    },
  });
}
