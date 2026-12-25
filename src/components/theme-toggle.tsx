'use client';

import { useEffect, useRef, useState } from 'react';
import { Moon } from './icons/Moon';
import { Sun } from './icons/Sun';
import { AnimatePresence, m } from './motion-lite';
import { cn } from '../lib/utils';
import { useChristmas } from './christmas/christmas';

const KEY = 'ledgr:theme';

type Theme = 'dark' | 'light';

function currentTheme(): Theme {
  try {
    const stored = localStorage.getItem(KEY);
    if (stored === 'light' || stored === 'dark') return stored;
  } catch {}
  return document.documentElement.classList.contains('light') ? 'light' : 'dark';
}

export function ThemeToggle({ className, withLabel = false }: { className?: string; withLabel?: boolean }) {
  // Christmas mode has no light variant, so the switch is hidden while it is on
  const { on: xmas } = useChristmas();
  const [theme, setTheme] = useState<Theme>('dark');
  const [ready, setReady] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setTheme(currentTheme());
    setReady(true);
  }, []);

  function toggle() {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    const rect = ref.current?.getBoundingClientRect();
    const root = document.documentElement;

    const applyTheme = () => {
      root.classList.toggle('light', next === 'light');
      root.style.colorScheme = next;
      try {
        localStorage.setItem(KEY, next);
      } catch {}
      setTheme(next);
    };

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };

    if (reduce || !rect || typeof doc.startViewTransition !== 'function') {
      applyTheme();
      return;
    }

    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );

    const transition = doc.startViewTransition(applyTheme);
    transition.ready
      .then(() => {
        root.animate(
          [
            { clipPath: `circle(0px at ${x}px ${y}px)`, filter: 'blur(18px)' },
            { clipPath: `circle(${endRadius}px at ${x}px ${y}px)`, filter: 'blur(0px)' },
          ],
          {
            duration: 700,
            easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
            pseudoElement: '::view-transition-new(root)',
          },
        );
      })
      .catch(() => {});
  }

  if (xmas) return null;

  const label = theme === 'light' ? 'الوضع الغامق' : 'الوضع الفاتح';

  return (
    <button
      ref={ref}
      type="button"
      data-sound="theme"
      onClick={toggle}
      aria-label={label}
      aria-pressed={theme === 'light'}
      className={cn(
        'group inline-flex items-center gap-2 rounded-2xl px-3 py-2 text-ivory/70 transition-colors hover:bg-tint/[0.06] hover:text-ivory',
        className,
      )}
    >
      <span className="relative grid h-5 w-5 place-items-center">
        <AnimatePresence initial={false}>
          {theme === 'light' ? (
            <m.span
              key="sun"
              initial={{ rotate: -120, scale: 0.3, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              exit={{ rotate: 120, scale: 0.3, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 320, damping: 24 }}
              className="absolute inset-0 grid place-items-center"
            >
              <Sun className="h-[18px] w-[18px]" strokeWidth={1.7} />
            </m.span>
          ) : (
            <m.span
              key="moon"
              initial={{ rotate: 120, scale: 0.3, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              exit={{ rotate: -120, scale: 0.3, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 320, damping: 24 }}
              className="absolute inset-0 grid place-items-center"
            >
              <Moon className="h-[18px] w-[18px]" strokeWidth={1.7} />
            </m.span>
          )}
        </AnimatePresence>
      </span>
      {withLabel ? <span className="text-[12.5px]">{ready ? label : ''}</span> : null}
    </button>
  );
}
