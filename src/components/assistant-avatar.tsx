'use client';

import { m } from './motion-lite';
import { useEffect, useState } from 'react';
import { cn } from '../lib/utils';
import { useChristmas } from './christmas/christmas';
import { useAssistantStyle, type AssistantFace, type AssistantShape, type AssistantStyle } from '../lib/assistant/style';

const BODY_GRADIENT =
  'radial-gradient(72% 62% at 26% 18%, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0) 62%), linear-gradient(135deg, #6062CE 0%, #575BCE 18%, #4C4FC6 36%, #4A44AE 52%, #4F3DA1 70%, #5C4397 85%, #6E4C8A 100%)';

const SMALL_GRADIENT =
  'radial-gradient(70% 62% at 26% 18%, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 58%), linear-gradient(135deg, #6062CE 0%, #5256CC 26%, #4B46B2 48%, #4E3CA2 70%, #64468F 100%)';

// Christmas mode: the same mark, gold through to evergreen. Nothing else about
// it changes, and it returns to the violet body the moment the mode is off.
const XMAS_GRADIENT =
  'radial-gradient(72% 62% at 26% 18%, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0) 62%), linear-gradient(135deg, #FAF6EC 0%, #E0565C 18%, #C4343A 38%, #A52A31 56%, #8E2229 70%, #2E7A55 90%, #123A2A 100%)';

const XMAS_SMALL =
  'radial-gradient(70% 62% at 26% 18%, rgba(255,255,255,0.38) 0%, rgba(255,255,255,0) 58%), linear-gradient(135deg, #FAF6EC 0%, #DA4B51 24%, #B22C33 50%, #8E2229 68%, #2E7A55 92%, #123A2A 100%)';

const BLOB_MASK = {
  WebkitMaskImage: 'url(/ledgr-blob-mask.svg)',
  maskImage: 'url(/ledgr-blob-mask.svg)',
  WebkitMaskSize: '100% 100%',
  maskSize: '100% 100%',
  WebkitMaskRepeat: 'no-repeat',
  maskRepeat: 'no-repeat',
} as const;

function shapeStyle(shape: AssistantShape) {
  if (shape === 'blob') return BLOB_MASK;
  return { borderRadius: shape === 'circle' ? '9999px' : '24%' } as const;
}

/**
 * The assistant's own mark: same body and eyes as the identity mark, but the
 * student picks its shape (blob / circle / square), its face (normal / smile /
 * angry) and whether the eyes blink. Saved per device in localStorage and used
 * everywhere the assistant appears.
 */
export function AssistantAvatar({
  size = 32,
  className,
  override,
  breathe = false,
  glow = false,
}: {
  size?: number;
  className?: string;
  /** Force a look (used by the settings preview and the option thumbnails). */
  override?: AssistantStyle;
  breathe?: boolean;
  /** A soft luminous halo that breathes around the mark. The mark itself stays still. */
  glow?: boolean;
}) {
  const saved = useAssistantStyle();
  const { on: xmas } = useChristmas();
  const [blinkPulse, setBlinkPulse] = useState(0);

  // a single deliberate blink, asked for when the mascot settles after its flight
  useEffect(() => {
    const handler = () => setBlinkPulse((n) => n + 1);
    window.addEventListener('kewex:blink', handler);
    return () => window.removeEventListener('kewex:blink', handler);
  }, []);
  const style = override ?? saved;
  const small = size <= 34;
  const shape = shapeStyle(style.shape);
  // The blink is a class, never a client-only decision: SSR and the browser must
  // agree on the markup. Reduced motion stops the animation in CSS instead.
  const blink = style.blink;

  return (
    <m.span
      aria-hidden="true"
      className={cn('relative inline-block shrink-0', glow && 'isolate', breathe && 'mark-breathe', className)}
      style={{ width: size, height: size }}
    >
      {glow ? (
        /* the halo is clipped to the mark's own frame: it never spills over the capsule, the name or the theme button */
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 -z-10 block -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full"
          style={{ width: size * 1.34, height: size * 1.34 }}
        >
          <span
            className="assistant-glow block h-full w-full rounded-full"
            style={{
              background:
                'radial-gradient(circle at 50% 50%, rgba(80,86,206,0.46) 0%, rgba(76,79,198,0.26) 30%, rgba(86,61,152,0.13) 50%, rgba(106,75,134,0.05) 66%, rgba(110,76,138,0.014) 80%, rgba(110,76,138,0) 90%)',
              filter: 'blur(2px)',
            }}
          />
        </span>
      ) : null}
      <span
        className="absolute inset-0 block"
        style={{
          ...shape,
          backgroundImage: xmas
            ? small
              ? XMAS_SMALL
              : XMAS_GRADIENT
            : small
              ? SMALL_GRADIENT
              : BODY_GRADIENT,
        }}
      />
      {small ? null : <span className="grain-overlay absolute inset-0 block" style={shape} />}
      <span
        className="pointer-events-none absolute inset-0 block"
        style={{
          ...shape,
          background: 'radial-gradient(46% 34% at 30% 18%, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0) 70%)',
        }}
      />
      <Face face={style.face} blink={blink} pulse={blink ? blinkPulse : 0} />
    </m.span>
  );
}

function Face({ face, blink, pulse = 0 }: { face: AssistantFace; blink: boolean; pulse?: number }) {
  const eye = pulse > 0 ? 'blink-once' : blink ? 'blink-eye' : undefined;
  const eyeKey = pulse > 0 ? `pulse-${pulse}` : 'loop';
  return (
    <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" fill="none">
      {face === 'normal' ? (
        <g key={eyeKey} className={eye}>
          <ellipse cx="38" cy="43" rx="5.6" ry="9.6" fill="#08080D" />
          <ellipse cx="62" cy="43" rx="5.6" ry="9.6" fill="#08080D" />
        </g>
      ) : null}

      {face === 'smile' ? (
        <g key={eyeKey} className={eye}>
          <path d="M31 45 Q38 35 45 45" stroke="#08080D" strokeWidth="4.4" strokeLinecap="round" />
          <path d="M55 45 Q62 35 69 45" stroke="#08080D" strokeWidth="4.4" strokeLinecap="round" />
          <path d="M36 63 Q50 75 64 63" stroke="#08080D" strokeWidth="4.2" strokeLinecap="round" />
        </g>
      ) : null}

      {face === 'angry' ? (
        <g>
          <path d="M30 34 L45 40" stroke="#08080D" strokeWidth="4.2" strokeLinecap="round" />
          <path d="M70 34 L55 40" stroke="#08080D" strokeWidth="4.2" strokeLinecap="round" />
          <g key={eyeKey} className={eye}>
            <ellipse cx="38" cy="48" rx="4.6" ry="5" fill="#08080D" />
            <ellipse cx="62" cy="48" rx="4.6" ry="5" fill="#08080D" />
          </g>
          <path d="M38 66 Q50 60 62 66" stroke="#08080D" strokeWidth="4" strokeLinecap="round" />
        </g>
      ) : null}
    </svg>
  );
}
