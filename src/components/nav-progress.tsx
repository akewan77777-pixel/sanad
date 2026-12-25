'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

/**
 * A hairline progress bar for the moment between tapping a link and the next
 * page arriving. Pages keep their current content on screen while the next one
 * loads (no skeleton, no empty boxes), so this is the only moving feedback.
 */
export function NavProgress() {
  const pathname = usePathname();
  const [running, setRunning] = useState(false);

  useEffect(() => {
    setRunning(false);
  }, [pathname]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const link = target?.closest?.('a[href^="/"]') as HTMLAnchorElement | null;
      if (!link) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (link.target && link.target !== '_self') return;
      if (link.getAttribute('href') === pathname) return;
      setRunning(true);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [pathname]);

  if (!running) return null;
  return <div className="nav-progress pointer-events-none fixed inset-x-0 top-0 z-[60] h-[2px]" aria-hidden="true" />;
}
