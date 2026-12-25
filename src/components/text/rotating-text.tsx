'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, m, useReducedMotion } from '../motion-lite';
import { cn } from '../../lib/utils';

/**
 * One line that swaps between short phrases.
 * All phrases are laid out invisibly in the same grid cell, so the box is always
 * as wide as the widest one and nothing below ever moves. Only one phrase is ever
 * painted: the outgoing one leaves completely before the next arrives, because two
 * Arabic words overlapping mid-fade read as a broken word.
 */
export function RotatingText({
  texts,
  className,
  direction = 'up',
  interval = 3800,
}: {
  texts: string[];
  className?: string;
  direction?: 'up' | 'down';
  interval?: number;
}) {
  const [index, setIndex] = useState(0);
  const [prev, setPrev] = useState(-1);
  const [onScreen, setOnScreen] = useState(true);
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver((entries) => setOnScreen(entries[0]?.isIntersecting ?? true), { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (texts.length < 2 || !onScreen || reduced) return;
    const t = window.setInterval(() => {
      setIndex((i) => {
        setPrev(i);
        return (i + 1) % texts.length;
      });
    }, interval);
    return () => window.clearInterval(t);
  }, [texts.length, interval, onScreen, reduced]);

  const enter = direction === 'down' ? '-0.7em' : '0.7em';
  const exit = direction === 'down' ? '0.7em' : '-0.7em';

  return (
    <span
      ref={ref}
      className={cn('relative inline-grid overflow-hidden py-[0.3em] -my-[0.3em] align-bottom', className)}
    >
      {texts.map((text) => (
        <span key={`w-${text}`} aria-hidden className="invisible col-start-1 row-start-1 whitespace-nowrap">
          {text}
        </span>
      ))}
      <AnimatePresence mode="wait" initial={false}>
        <m.span
          key={texts[index]}
          className="col-start-1 row-start-1 whitespace-nowrap"
          initial={{ y: 0, opacity: 1 }}
          animate={{ y: '0em', opacity: 1, transition: { duration: reduced ? 0 : 0.3, ease: [0.22, 1, 0.36, 1] } }}
          exit={{ y: exit, opacity: 0, transition: { duration: reduced ? 0 : 0.12, ease: 'easeIn' } }}
        >
          {texts[index]}
        </m.span>
      </AnimatePresence>
    </span>
  );
}
