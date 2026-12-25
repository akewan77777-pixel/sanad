'use client';

import { m, useReducedMotion } from './motion-lite';
import { cn } from '../lib/utils';

export type MascotMood = 'idle' | 'happy' | 'angry';

const maskStyle = {
  WebkitMaskImage: 'url(/ledgr-blob-mask.svg)',
  maskImage: 'url(/ledgr-blob-mask.svg)',
  WebkitMaskSize: '100% 100%',
  maskSize: '100% 100%',
  WebkitMaskRepeat: 'no-repeat',
  maskRepeat: 'no-repeat',
  backgroundImage: 'radial-gradient(72% 62% at 26% 18%, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0) 62%), linear-gradient(135deg, #6062CE 0%, #575BCE 18%, #4C4FC6 36%, #4A44AE 52%, #4F3DA1 70%, #5C4397 85%, #6E4C8A 100%)',
} as const;

const bodyMotion: Record<MascotMood, { rotate: number; scale: number; y: number }> = {
  idle: { rotate: 0, scale: 1, y: 0 },
  happy: { rotate: -6, scale: 1.06, y: -3 },
  angry: { rotate: 6, scale: 0.96, y: 1 },
};

/**
 * LEDGR mascot: the identity blob with a face.
 * Decorative only — it never opens the assistant and has no click behaviour.
 */
export function Mascot({ mood = 'idle', size = 52, className }: { mood?: MascotMood; size?: number; className?: string }) {
  const reduce = useReducedMotion();
  const target = reduce ? { rotate: 0, scale: 1, y: 0 } : bodyMotion[mood];

  return (
    <m.span
      aria-hidden="true"
      className={cn('kx-mascot relative inline-block shrink-0', className)}
      style={{ width: size, height: size }}
      animate={target}
      transition={
        reduce
          ? { duration: 0 }
          : mood === 'idle'
            ? { type: 'spring', stiffness: 220, damping: 18 }
            : { type: 'spring', stiffness: 340, damping: 12 }
      }
    >
      <span className="absolute inset-0 block" style={maskStyle} />
      <span
        className="grain-overlay pointer-events-none absolute inset-0 block"
        style={{ WebkitMaskImage: 'url(/ledgr-blob-mask.svg)', maskImage: 'url(/ledgr-blob-mask.svg)', WebkitMaskSize: '100% 100%', maskSize: '100% 100%', WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat' }}
      />
      {/* soft gloss */}
      <span
        className="pointer-events-none absolute inset-0 block"
        style={{
          background: 'radial-gradient(46% 34% at 30% 18%, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0) 70%)',
          WebkitMaskImage: 'url(/ledgr-blob-mask.svg)',
          maskImage: 'url(/ledgr-blob-mask.svg)',
          WebkitMaskSize: '100% 100%',
          maskSize: '100% 100%',
          WebkitMaskRepeat: 'no-repeat',
          maskRepeat: 'no-repeat',
        }}
      />

      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" fill="none">
        {/* eyes: idle */}
        <m.g
          animate={{ opacity: mood === 'idle' ? 1 : 0 }}
          transition={{ duration: reduce ? 0 : 0.16 }}
        >
          <g className="blink-eye">
            <ellipse cx="38" cy="43" rx="4.6" ry="8.4" fill="#08080D" />
            <ellipse cx="62" cy="43" rx="4.6" ry="8.4" fill="#08080D" />
          </g>
        </m.g>

        {/* eyes: happy arcs */}
        <m.g
          animate={{ opacity: mood === 'happy' ? 1 : 0 }}
          transition={{ duration: reduce ? 0 : 0.16 }}
        >
          <path d="M31 45 Q38 35 45 45" stroke="#08080D" strokeWidth="4.4" strokeLinecap="round" />
          <path d="M55 45 Q62 35 69 45" stroke="#08080D" strokeWidth="4.4" strokeLinecap="round" />
          <path d="M36 63 Q50 75 64 63" stroke="#08080D" strokeWidth="4.2" strokeLinecap="round" />
        </m.g>

        {/* eyes: angry */}
        <m.g
          animate={{ opacity: mood === 'angry' ? 1 : 0 }}
          transition={{ duration: reduce ? 0 : 0.16 }}
        >
          <path d="M30 34 L45 40" stroke="#08080D" strokeWidth="4.2" strokeLinecap="round" />
          <path d="M70 34 L55 40" stroke="#08080D" strokeWidth="4.2" strokeLinecap="round" />
          <ellipse cx="38" cy="48" rx="4.4" ry="4.6" fill="#08080D" />
          <ellipse cx="62" cy="48" rx="4.4" ry="4.6" fill="#08080D" />
          <path d="M38 66 Q50 60 62 66" stroke="#08080D" strokeWidth="4" strokeLinecap="round" />
        </m.g>
      </svg>

      {/* shine sweep on reaction */}
      <m.span
        className="pointer-events-none absolute inset-0 block"
        style={{
          background: 'linear-gradient(115deg, rgba(255,255,255,0) 35%, rgba(255,255,255,0.7) 50%, rgba(255,255,255,0) 65%)',
          WebkitMaskImage: 'url(/ledgr-blob-mask.svg)',
          maskImage: 'url(/ledgr-blob-mask.svg)',
          WebkitMaskSize: '100% 100%',
          maskSize: '100% 100%',
          WebkitMaskRepeat: 'no-repeat',
          maskRepeat: 'no-repeat',
        }}
        animate={reduce || mood === 'idle' ? { opacity: 0, x: '-40%' } : { opacity: [0, 1, 0], x: ['-40%', '40%', '40%'] }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
      />
    </m.span>
  );
}
