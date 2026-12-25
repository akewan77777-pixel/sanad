'use client';

import { m, useReducedMotion } from './motion-lite';
import { useEffect, useRef, useState } from 'react';

export function RevealText({
  text,
  className,
  delay = 0,
  as = 'h1',
}: {
  text: string;
  className?: string;
  delay?: number;
  as?: 'h1' | 'h2' | 'p' | 'span' | 'div';
}) {
  const reduce = useReducedMotion();
  const words = text.split(' ');
  const Tag = m[as];
  // Content is always visible: the reveal only moves it a few pixels, never hides it,
  // so a slow or failed script can never leave the page blank.
  return (
    <Tag
      className={className}
      initial={false}
      animate={reduce ? undefined : 'show'}
      variants={reduce ? undefined : { show: { transition: { staggerChildren: 0.055, delayChildren: delay } } }}
    >
      {words.map((word, i) => (
        <m.span
          key={`${word}-${i}`}
          className="inline-block"
          variants={
            reduce
              ? undefined
              : { hidden: { y: '0.25em' }, show: { y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } } }
          }
        >
          {word}
          {i < words.length - 1 ? '\u00A0' : ''}
        </m.span>
      ))}
    </Tag>
  );
}

export function CountUp({ value, className, suffix = '' }: { value: number; className?: string; suffix?: string }) {
  const reduce = useReducedMotion();
  // Always start at 0 so the server and the first client render agree; the
  // effect jumps straight to the value when motion is reduced.
  const [shown, setShown] = useState(0);
  const ref = useRef<HTMLSpanElement | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (reduce) {
      setShown(value);
      return;
    }
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting || started.current) return;
        started.current = true;
        const start = performance.now();
        const tick = (now: number) => {
          const p = Math.min(1, (now - start) / 900);
          const eased = 1 - Math.pow(1 - p, 3);
          setShown(Math.round(value * eased));
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [value, reduce]);

  return (
    <span ref={ref} className={className}>
      {new Intl.NumberFormat('en-US').format(shown)}
      {suffix}
    </span>
  );
}
