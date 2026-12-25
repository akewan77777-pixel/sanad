'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, m, useReducedMotion } from '../motion-lite';
import { cn } from '../../lib/utils';

/**
 * Whole phrases that flip on the X axis.
 * Arabic letters join inside a word, so the flip is per word, never per letter, and
 * only one phrase is painted at a time: the old one leaves before the new one lands.
 */
export function FlipWords({
  words,
  className,
  duration = 3400,
  stagger = 80,
}: {
  words: string[];
  className?: string;
  duration?: number;
  stagger?: number;
}) {
  const [index, setIndex] = useState(0);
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
    if (words.length < 2 || !onScreen || reduced) return;
    const t = window.setInterval(() => setIndex((i) => (i + 1) % words.length), duration);
    return () => window.clearInterval(t);
  }, [words.length, duration, onScreen, reduced]);

  const parts = words[index].split(' ');

  return (
    <span
      ref={ref}
      className={cn('relative inline-grid overflow-hidden pb-[0.18em] -mb-[0.18em] align-bottom', className)}
      style={{ perspective: 700 }}
    >
      {words.map((word) => (
        <span key={`w-${word}`} aria-hidden className="invisible col-start-1 row-start-1 whitespace-nowrap">
          {word}
        </span>
      ))}
      <AnimatePresence mode="wait" initial={false}>
        <m.span
          key={words[index]}
          className="col-start-1 row-start-1 whitespace-nowrap"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0 : 0.16 }}
        >
          {parts.map((part, i) => (
            <m.span
              key={`${part}-${i}`}
              className="inline-block"
              style={{ transformOrigin: '50% 100%', transformStyle: 'preserve-3d' }}
              initial={{ rotateX: 0, y: '0em' }}
              animate={{ rotateX: 0, y: '0em' }}
              exit={{ rotateX: 78, y: '-0.04em' }}
              transition={{
                duration: reduced ? 0 : 0.42,
                delay: reduced ? 0 : (i * stagger) / 1000,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              {part}
              {i < parts.length - 1 ? '\u00A0' : ''}
            </m.span>
          ))}
        </m.span>
      </AnimatePresence>
    </span>
  );
}
