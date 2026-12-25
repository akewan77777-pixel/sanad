'use client';

import { m, useReducedMotion } from './motion-lite';
import { usePathname } from 'next/navigation';

/** Soft enter for every route change: a short lift and fade, signature easing. */
export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const reduce = useReducedMotion();

  return (
    <m.div
      key={pathname}
      className="sand-dissolve"
      initial={false}
      animate={reduce ? undefined : { y: 0 }}
      transition={reduce ? undefined : { duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </m.div>
  );
}
