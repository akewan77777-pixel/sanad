'use client';

import type { CSSProperties } from 'react';
import { cn } from '../../lib/utils';

/**
 * A light sweep across the words. With `wave`, each word lifts in turn.
 * The wave moves whole words, not letters, so Arabic joining stays intact.
 */
export function ShimmeringText({
  text,
  className,
  wave = false,
  duration = 2600,
}: {
  text: string;
  className?: string;
  wave?: boolean;
  duration?: number;
}) {
  const style = { '--kx-shimmer-duration': `${duration}ms` } as CSSProperties;

  if (!wave) {
    return (
      <span className={cn('kx-shimmer inline-block', className)} style={style}>
        {text}
      </span>
    );
  }

  const words = text.split(' ');
  return (
    <span className={cn('inline-block', className)}>
      {words.map((word, i) => (
        <span key={`${word}-${i}`} className="kx-wave-word" style={{ animationDelay: `${i * 110}ms` }}>
          <span className="kx-shimmer inline-block" style={style}>
            {word}
            {i < words.length - 1 ? '\u00A0' : ''}
          </span>
        </span>
      ))}
    </span>
  );
}
