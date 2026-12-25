'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { installSoundUnlock, play } from '../lib/sound/soundSettings';

/**
 * One delegated listener for the whole app: no duplicate handlers, nothing plays
 * while sound is off, hover is skipped on touch devices.
 */
export function SoundBridge() {
  const pathname = usePathname();

  useEffect(() => {
    installSoundUnlock();
  }, []);

  useEffect(() => {
    play('navigate');
  }, [pathname]);

  useEffect(() => {
    // anything a finger or cursor can press gets a sound
    const interactive =
      'button, a, [role="button"], [role="tab"], [role="option"], [role="switch"], [role="menuitem"], summary, label, select, input, textarea, [tabindex]:not([tabindex="-1"]), [data-sound]';
    const onClick = (event: MouseEvent) => {
      const target = (event.target as HTMLElement | null)?.closest<HTMLElement>(interactive);
      if (!target) return;
      const explicit = target.getAttribute('data-sound');
      play((explicit as never) ?? 'click');
    };

    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    let lastHover = 0;
    const onOver = (event: PointerEvent) => {
      const target = (event.target as HTMLElement | null)?.closest<HTMLElement>(interactive);
      if (!target) return;
      const now = performance.now();
      if (now - lastHover < 220) return;
      lastHover = now;
      play('hover');
    };

    document.addEventListener('click', onClick, true);
    if (fine) document.addEventListener('pointerover', onOver, { passive: true });
    return () => {
      document.removeEventListener('click', onClick, true);
      if (fine) document.removeEventListener('pointerover', onOver);
    };
  }, []);

  return null;
}
