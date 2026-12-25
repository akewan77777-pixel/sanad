'use client';

import { m, useReducedMotion } from '../motion-lite';
import { cn } from '../../lib/utils';

/** Words settle in one after another, once, when the block is first seen. */
export function TextGenerateEffect({
  text,
  className,
  stagger = 38,
  duration = 320,
}: {
  text: string;
  className?: string;
  stagger?: number;
  duration?: number;
}) {
  const reduced = useReducedMotion();
  const words = text.split(' ').filter(Boolean);

  if (reduced) return <span className={className}>{text}</span>;

  return (
    <span className={cn('inline', className)}>
      {words.map((word, i) => (
        <m.span
          key={`${word}-${i}`}
          className="inline-block whitespace-pre"
          initial={{ opacity: 1, y: 0, filter: 'none' }}
          whileInView={{ opacity: 1, y: '0em', filter: 'blur(0px)' }}
          viewport={{ once: true, margin: '0px 0px -12% 0px' }}
          transition={{ duration: duration / 1000, delay: (i * stagger) / 1000, ease: [0.22, 1, 0.36, 1] }}
        >
          {word}
          {i < words.length - 1 ? ' ' : ''}
        </m.span>
      ))}
    </span>
  );
}
