'use client';

import { useEffect, useState } from 'react';
import { Moon } from './icons/Moon';
import { Sun } from './icons/Sun';
import { cn } from '../lib/utils';
import { useChristmas } from './christmas/christmas';

const KEY = 'ledgr:theme';

type Theme = 'dark' | 'light';

const SEGMENTS = [
  { key: 'dark' as const, label: 'غامق', Icon: Moon },
  { key: 'light' as const, label: 'فاتح', Icon: Sun },
];

/** A real, visible switch for «تغيير المظهر»: two named buttons, current one lit. */
export function ThemeSwitch({ className }: { className?: string }) {
  // Christmas mode has no light variant: the switch is hidden while it is on
  const { on: xmas } = useChristmas();
  const [theme, setTheme] = useState<Theme>('dark');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(KEY);
    } catch {}
    const initial: Theme =
      stored === 'light' || stored === 'dark'
        ? stored
        : document.documentElement.classList.contains('light')
          ? 'light'
          : 'dark';
    setTheme(initial);
    setReady(true);
  }, []);

  // the header toggle writes the same choice: follow it so both controls agree
  useEffect(() => {
    const sync = () => setTheme(document.documentElement.classList.contains('light') ? 'light' : 'dark');
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('storage', sync);
    return () => {
      observer.disconnect();
      window.removeEventListener('storage', sync);
    };
  }, []);

  const choose = (next: Theme) => {
    if (next === theme) return;
    const root = document.documentElement;
    const commit = () => {
      root.classList.toggle('light', next === 'light');
      root.style.colorScheme = next;
      try {
        localStorage.setItem(KEY, next);
      } catch {}
      setTheme(next);
    };
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || typeof doc.startViewTransition !== 'function') {
      commit();
      return;
    }
    const transition = doc.startViewTransition(commit);
    transition.ready
      .then(() => {
        root.animate([{ opacity: 0.6 }, { opacity: 1 }], {
          duration: 420,
          easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
          pseudoElement: '::view-transition-new(root)',
        });
      })
      .catch(() => {});
  };

  if (xmas) return null;

  return (
    <div className={cn('glass-strong inline-flex items-center gap-1 rounded-full p-1', className)}>
      {SEGMENTS.map(({ key, label, Icon }) => {
        const active = ready && theme === key;
        return (
          <button
            key={key}
            type="button"
            data-sound="theme"
            onClick={() => choose(key)}
            aria-pressed={active}
            aria-label={key === 'dark' ? 'الوضع الغامق' : 'الوضع الفاتح'}
            className={cn(
              'inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[12px] font-semibold transition-all duration-300',
              active
                ? 'bg-lime text-obsidian shadow-[0_10px_24px_-16px_rgba(44,72,233,0.95)]'
                : 'text-ivory/60 hover:text-ivory',
            )}
          >
            <Icon className="h-4 w-4" strokeWidth={1.8} />
            {label}
          </button>
        );
      })}
    </div>
  );
}
