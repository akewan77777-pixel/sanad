'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';

/**
 * The seasonal door, v4: real window frost.
 *
 * The material is a macro photograph of frost ferns on glass (Pexels 6434745,
 * Pexels License), keyed off its dark background and shipped on black, so the
 * layer composites additively: mix-blend-mode screen adds cold white-blue light
 * and can never dim the page underneath. Four bands sit on the four edges, each
 * oriented so the fronds grow inward, each masked so the frost dissolves before
 * it reaches the middle. At the moment the frost is densest the real theme
 * variables swap, hidden inside it. Then it thaws: the frost releases, droplets
 * run down, and the new world is already underneath.
 */


export function SeasonTimeline({
  dir,
  onSwap,
  onDone,
}: {
  dir: 'in' | 'out';
  onSwap: () => void;
  onDone: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const swap = useRef(onSwap);
  const done = useRef(onDone);
  swap.current = onSwap;
  done.current = onDone;

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const one = (s: string) => el.querySelector<HTMLElement>(s);
    const ice = one('.kx-frost-ice');
    const cold = one('.kx-frost-cold');
    const edge = one('.kx-frost-edge');
    const glow = one('.kx-frost-glow');
    const drops = Array.from(el.querySelectorAll<HTMLElement>('.kx-frost-drop'));
    const fernA = one('.kx-fern--a');
    const fernB = one('.kx-fern--b');

    const tl = gsap.timeline({
      defaults: { ease: 'power2.out', overwrite: 'auto' },
      onComplete: () => done.current(),
    });

    // the frost creeps in from the four edges, each frond band branching inward
    tl.set(el, { autoAlpha: 1 }, 0);
    if (fernA) tl.fromTo(fernA, { opacity: 0, scale: 1.05 }, { opacity: 0.45, scale: 1, duration: 0.42, ease: 'power2.out' }, 0);
    if (fernB) tl.fromTo(fernB, { opacity: 0, scale: 1.1 }, { opacity: 1, scale: 1, duration: 0.62, ease: 'power2.out' }, 0.14);
    if (ice) tl.fromTo(ice, { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'power2.out' }, 0);
    if (cold) tl.fromTo(cold, { opacity: 0 }, { opacity: 0.9, duration: 0.5, ease: 'power2.out' }, 0.06);
    if (edge) tl.fromTo(edge, { opacity: 0 }, { opacity: 1, duration: 0.4, ease: 'power2.out' }, 0.34);
    if (glow) tl.fromTo(glow, { opacity: 0, scale: 0.9 }, { opacity: 0.85, scale: 1, duration: 0.55, ease: 'power2.out' }, 0.3);

    // the palette changes while the ice is at its thickest
    tl.add(() => swap.current(), 0.9);
    tl.to({}, { duration: 0.18 }, 0.9);

    // thaw: the ice releases, droplets run down, the world underneath comes up
    if (fernB) tl.to(fernB, { opacity: 0, scale: 1.03, duration: 0.7, ease: 'power1.inOut' }, 1.16);
    if (fernA) tl.to(fernA, { opacity: 0, duration: 0.5, ease: 'power1.inOut' }, 1.16);
    if (ice) tl.to(ice, { opacity: 0, duration: 0.5, ease: 'power1.inOut' }, 1.2);
    if (cold) tl.to(cold, { opacity: 0, duration: 0.7, ease: 'power1.inOut' }, 1.2);
    if (glow) tl.to(glow, { opacity: 0, duration: 0.6, ease: 'power1.inOut' }, 1.34);
    if (edge) tl.to(edge, { opacity: 0, duration: 0.42, ease: 'power1.in' }, 1.56);
    if (drops.length) {
      tl.fromTo(
        drops,
        { opacity: 0, y: -6, scaleY: 0.7 },
        { opacity: 0.85, y: 0, scaleY: 1, duration: 0.22, stagger: 0.035, ease: 'power1.out' },
        1.18,
      ).to(drops, { opacity: 0, y: 64, scaleY: 1.5, duration: 0.62, stagger: 0.04, ease: 'power2.in' }, 1.34);
    }
    tl.to(el, { autoAlpha: 0, duration: 0.22, ease: 'power1.in' }, 1.92);

    if (typeof window !== 'undefined' && window.location.href.includes('tldebug')) {
      (window as unknown as { __tl?: gsap.core.Timeline }).__tl = tl;
    }

    return () => {
      tl.kill();
    };
  }, [dir]);

  return (
    <div ref={root} className={`kx-frost kx-frost--${dir}`} aria-hidden="true">
      <span className="kx-frost-glow" />
      <span className="kx-frost-ice" />
      <span className="kx-fern kx-fern--a" />
      <span className="kx-fern kx-fern--b" />
      <span className="kx-frost-cold" />
      <span className="kx-frost-edge" />
      <span className="kx-frost-drops">
        {Array.from({ length: 7 }).map((_, i) => (
          <span
            key={i}
            className="kx-frost-drop"
            style={{ left: `${8 + i * 13}%`, top: `${18 + ((i * 37) % 46)}%`, height: `${16 + (i % 3) * 9}px` }}
          />
        ))}
      </span>
    </div>
  );
}
