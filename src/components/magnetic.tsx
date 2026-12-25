'use client';

import { m, useReducedMotion } from './motion-lite';
import { useRef, useState } from 'react';

/**
 * Pulls its child a few pixels toward the pointer while hovering.
 * Pointer-fine devices only; stays still when the user asks for reduced m.
 */
export function Magnetic({
  children,
  className,
  strength = 7,
}: {
  children: React.ReactNode;
  className?: string;
  strength?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  function onMove(event: React.MouseEvent<HTMLDivElement>) {
    if (reduce) return;
    const node = ref.current;
    if (!node) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const rect = node.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dx = (event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    const dy = (event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
    setOffset({
      x: Math.max(-1, Math.min(1, dx)) * strength,
      y: Math.max(-1, Math.min(1, dy)) * strength,
    });
  }

  return (
    <m.div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={() => setOffset({ x: 0, y: 0 })}
      animate={offset}
      transition={{ type: 'spring', stiffness: 240, damping: 16, mass: 0.35 }}
      className={className}
      style={{ willChange: 'transform' }}
    >
      {children}
    </m.div>
  );
}
