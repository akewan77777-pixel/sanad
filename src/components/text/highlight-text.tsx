'use client';

import { useEffect, useRef, useState } from 'react';
import { m, useReducedMotion } from '../motion-lite';
import { cn } from '../../lib/utils';

/** A highlighter stroke that sweeps in behind a phrase, once, when it is seen. */
export function HighlightText({
  text,
  className,
  delay = 0.15,
}: {
  text: string;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [origin, setOrigin] = useState<'right' | 'left'>('right');
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    setOrigin(getComputedStyle(el).direction === 'rtl' ? 'right' : 'left');
  }, []);

  return (
    <span ref={ref} className={cn('relative inline-block', className)}>
      <m.span
        aria-hidden
        className="absolute inset-x-[-0.1em] bottom-[0.1em] h-[0.5em] rounded-[0.18em] bg-[linear-gradient(90deg,rgba(196,52,58,0.42),rgba(224,86,92,0.30))]"
        style={{ transformOrigin: origin }}
        initial={reduced ? { scaleX: 1 } : { scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true, margin: '0px 0px -12% 0px' }}
        transition={{ duration: reduced ? 0 : 0.6, delay: reduced ? 0 : delay, ease: [0.22, 1, 0.36, 1] }}
      />
      <span className="relative">{text}</span>
    </span>
  );
}
