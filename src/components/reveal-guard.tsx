'use client';

import { useEffect } from 'react';

const TARGETS = '.animate-rise, [data-reveal]';

/** Forces an element that is still see-through back to its resting, visible state. */
function force(el: HTMLElement) {
  const opacity = Number(getComputedStyle(el).opacity);
  if (opacity < 1) {
    el.style.opacity = '1';
    el.style.transform = 'none';
    el.style.animation = 'none';
    el.style.transition = 'none';
  }
}

function sweep() {
  document.querySelectorAll<HTMLElement>(TARGETS).forEach(force);
}

/**
 * Fail-safe for entrance animations: a decorative reveal must never be able to
 * leave content invisible. Anything still transparent after the animation window
 * is shown as-is. Runs without IntersectionObserver support too, and re-checks
 * after client-side navigation.
 */
export function RevealGuard() {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // No observer, no animation support: show everything at once.
    if (typeof IntersectionObserver === 'undefined') {
      sweep();
      return;
    }

    const timers: number[] = [];
    const check = () => {
      timers.push(window.setTimeout(sweep, 700));
    };
    check();

    let debounce = 0;
    const observer = new MutationObserver(() => {
      window.clearTimeout(debounce);
      debounce = window.setTimeout(check, 120);
    });
    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      window.clearTimeout(debounce);
      observer.disconnect();
    };
  }, []);

  return null;
}
