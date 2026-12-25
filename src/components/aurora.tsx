'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Ambient aurora lighting: layered radial light fields, no discrete shapes.
 * Pointer parallax is desktop-only and disabled for reduced motion.
 */
export function Aurora() {
  const ref = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  // The decorative background never competes with the first paint.
  useEffect(() => {
    const idle =
      typeof window.requestIdleCallback === 'function'
        ? window.requestIdleCallback(() => setReady(true), { timeout: 1200 })
        : window.setTimeout(() => setReady(true), 300);
    return () => {
      if (typeof window.cancelIdleCallback === 'function' && typeof idle === 'number') {
        window.cancelIdleCallback(idle);
      }
    };
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (reduce || !fine) return;

    let raf = 0;
    let tx = 0;
    let ty = 0;
    const apply = () => {
      raf = 0;
      el.style.setProperty('--ax', tx.toFixed(4));
      el.style.setProperty('--ay', ty.toFixed(4));
    };
    const onMove = (e: PointerEvent) => {
      tx = e.clientX / window.innerWidth - 0.5;
      ty = e.clientY / window.innerHeight - 0.5;
      if (!raf) raf = requestAnimationFrame(apply);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  if (!ready) return <div className="aurora" aria-hidden="true" />;

  return (
    <div ref={ref} className="aurora" aria-hidden="true">
      <div className="aurora__lime" />
      <div className="aurora__violet" />
      <div className="aurora__plum" />
      <svg className="aurora__blobs" viewBox="0 0 1200 900" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="sf-a" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#244BFF" />
            <stop offset="100%" stopColor="#7656DB" />
          </linearGradient>
          <linearGradient id="sf-b" x1="1" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7656DB" />
            <stop offset="100%" stopColor="#E5A0C6" />
          </linearGradient>
          <linearGradient id="sf-c" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="#315CFF" />
            <stop offset="100%" stopColor="#A99AF5" />
          </linearGradient>
          <filter id="sf-warp" x="-25%" y="-25%" width="150%" height="150%">
            <feTurbulence type="fractalNoise" baseFrequency="0.009 0.014" numOctaves="3" seed="11" result="warpNoise" />
            <feDisplacementMap in="SourceGraphic" in2="warpNoise" scale="64" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
        <g filter="url(#sf-warp)">
        <path
          className="aurora__blob aurora__blob--a"
          fill="url(#sf-a)"
          d="M212 168c78-46 176-28 236 32s70 152 26 232-134 128-224 112-158-92-166-180 50-150 128-196Z"
        />
        <path
          className="aurora__blob aurora__blob--b"
          fill="url(#sf-b)"
          d="M980 96c86 34 138 122 122 208s-96 154-186 156-176-52-198-140 22-176 106-214 70-44 156-10Z"
        />
        <path
          className="aurora__blob aurora__blob--c"
          fill="url(#sf-c)"
          d="M612 520c96-22 190 34 216 122s-24 178-110 208-186 0-226-82 24-226 120-248Z"
        />
        </g>
      </svg>
      <div className="aurora__grain" />
      <div className="aurora__veil" />
    </div>
  );
}
