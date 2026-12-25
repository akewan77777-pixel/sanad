'use client';

import { LazyMotion, domAnimation } from './motion-lite';
import type { ReactNode } from 'react';

/**
 * The lightweight entry point of the animation library. Every component uses
 * `m` instead of `motion`, so only the features actually needed ship and the
 * rest of the library stays out of the startup bundle.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict={false}>
      {children}
    </LazyMotion>
  );
}
