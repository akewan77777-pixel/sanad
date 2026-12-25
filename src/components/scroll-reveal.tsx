'use client';

import { m, useReducedMotion } from './motion-lite';
import { scrollReveal } from '../lib/motion/interactionPresets';

/** Staggered scroll reveal: transform + opacity only, simple fade for reduced m. */
export function ScrollReveal({
  children,
  delay = 0,
  className,
  amount = 0.15,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  amount?: number;
}) {
  const reduce = useReducedMotion();
  // Keep one markup shape for server and client; reduced motion only skips the m.
  return (
    <m.div
      className={className}
      initial={false}
      whileInView={reduce ? undefined : { y: 0 }}
      viewport={{ once: true, amount }}
      transition={reduce ? undefined : { ...scrollReveal().transition, delay }}
    >
      {children}
    </m.div>
  );
}
