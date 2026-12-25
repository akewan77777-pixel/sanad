'use client';

import { useEffect } from 'react';

/**
 * Tells plain scripts (the particle word, recovery helpers) that React has
 * finished hydrating, so nothing outside React injects DOM into a tree that
 * React is still comparing against the server HTML.
 */
export function HydrationSignal() {
  useEffect(() => {
    (window as unknown as { __kxHydrated?: boolean }).__kxHydrated = true;
    try {
      window.dispatchEvent(new Event('kx:hydrated'));
    } catch {
      /* ignore */
    }
  }, []);
  return null;
}
