'use client';

import { BRAND } from '@/lib/brand';

import { useEffect } from 'react';

/**
 * The service worker only runs on the primary hosts. Any other origin (preview hosts)
 * actively unregisters itself and clears caches, so a stale shell can never stick.
 */
const PRIMARY_HOSTS = ['kewex.vercel.app', 'sanad-acad.vercel.app', 'k1-commerce.vercel.app', 'ledgr-now.vercel.app', 'commerce-one-green.vercel.app', 'ledgr-preview.vercel.app', 'localhost', '127.0.0.1'];

export function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    if (process.env.NODE_ENV !== 'production') return;

    const host = window.location.hostname;
    const allowed = PRIMARY_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));

    if (!allowed) {
      // secondary host: remove any worker and every cache this origin ever created
      void (async () => {
        try {
          const regs = await navigator.serviceWorker.getRegistrations();
          await Promise.all(regs.map((reg) => reg.unregister()));
          if ('caches' in window) {
            const keys = await caches.keys();
            await Promise.all(keys.map((key) => caches.delete(key)));
          }
        } catch {
          /* nothing to clean */
        }
      })();
      return;
    }

    // A new worker taking over must replace the running shell, not sit behind it.
    const onControllerChange = () => {
      try {
        if (sessionStorage.getItem('kx:sw-reloaded') === '1') return;
        sessionStorage.setItem('kx:sw-reloaded', '1');
      } catch {
        return;
      }
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);

    let reg: ServiceWorkerRegistration | null = null;
    const check = () => {
      void reg?.update().catch(() => null);
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') check();
    };

    const t = window.setTimeout(() => {
      navigator.serviceWorker
        .register('/sw.js', { updateViaCache: 'none' })
        .then((r) => {
          reg = r;
          return r.update().catch(() => null);
        })
        .catch(() => null);
    }, 1200);
    window.addEventListener('focus', check);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('focus', check);
      document.removeEventListener('visibilitychange', onVisible);
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
    };
  }, []);

  return null;
}
