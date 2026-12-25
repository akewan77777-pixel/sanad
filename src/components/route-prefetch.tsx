'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';

/**
 * Warms the router cache for the routes the person is most likely to open next,
 * so a tap renders from cache instead of waiting on the server round trip.
 */
export function RoutePrefetch({ routes }: { routes: string[] }) {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    let cancelled = false;
    const warm = () => {
      if (cancelled) return;
      for (const href of routes) {
        if (href === pathname) continue;
        try {
          router.prefetch(href);
        } catch {
          /* prefetch is best effort */
        }
      }
    };
    // first pass right away, second pass once the current page has settled
    warm();
    const timer = window.setTimeout(warm, 1200);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [router, routes, pathname]);

  return null;
}
