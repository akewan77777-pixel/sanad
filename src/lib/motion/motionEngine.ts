/**
 * Motion engine: one source of truth for timings and curves.
 * Only transform and opacity are animated; anything decorative is skipped for
 * reduced motion and paused while the page is hidden.
 */

export const EASE_SIGNATURE: [number, number, number, number] = [0.16, 1, 0.3, 1];
export const EASE_SOFT: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const DURATION = {
  instant: 0.12,
  micro: 0.2,
  quick: 0.32,
  page: 0.42,
  reveal: 0.55,
  slow: 0.8,
} as const;

export const SPRING = {
  nav: { type: 'spring', stiffness: 240, damping: 28, mass: 0.9 },
  card: { type: 'spring', stiffness: 220, damping: 26, mass: 0.9 },
} as const;

export function prefersReducedMotion() {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function isTouchOnly() {
  if (typeof window === 'undefined') return false;
  return !window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

/** Decorative animation pauses when the tab is not visible. */
export function onPageVisible(callback: () => void) {
  if (typeof document === 'undefined') return () => {};
  const handler = () => {
    if (!document.hidden) callback();
  };
  document.addEventListener('visibilitychange', handler);
  return () => document.removeEventListener('visibilitychange', handler);
}
