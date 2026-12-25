'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Snowflake } from '../icons/Snowflake';
import dynamic from 'next/dynamic';

// GSAP (٣٣ كيلو) بيتحمّل بس لحظة ما حد يفتح/يقفل وضع الكريسماس، مش مع كل صفحة
const SeasonTimeline = dynamic(() => import('./season-timeline').then((m) => m.SeasonTimeline), { ssr: false });
import { play } from '../../lib/sound/soundSettings';
import { ChristmasBackground } from './background';
import { SnowSystem } from './snow-system';

const KEY = 'kewex:xmas';
const THEME_KEY = 'ledgr:theme';

type Ctx = { on: boolean; season: boolean; toggle: () => void; busy: boolean };
const ChristmasContext = createContext<Ctx>({ on: false, season: false, toggle: () => {}, busy: false });

export function useChristmas() {
  return useContext(ChristmasContext);
}

function applyTheme(on: boolean) {
  const root = document.documentElement;
  if (on) root.setAttribute('data-xmas', '1');
  else root.removeAttribute('data-xmas');
  try {
    if (on) localStorage.setItem(KEY, '1');
    else localStorage.removeItem(KEY);
  } catch {
    /* private mode */
  }
}

/**
 * Christmas mode is dark only. While it is on the page is forced to the dark
 * look, and the user's own stored light/dark choice is left untouched in
 * localStorage, so turning the mode off puts them back exactly where they were.
 */
function forceDark() {
  const root = document.documentElement;
  root.classList.remove('light');
  root.classList.add('dark');
  root.style.colorScheme = 'dark';
}

function restoreTheme() {
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(THEME_KEY);
  } catch {
    /* ignore */
  }
  const theme = stored === 'light' ? 'light' : 'dark';
  const root = document.documentElement;
  root.classList.toggle('light', theme === 'light');
  root.classList.toggle('dark', theme === 'dark');
  root.style.colorScheme = theme;
}

/**
 * The season runs on the server's clock: outside it the toggle never renders and
 * any stored choice is dropped, so every device returns to the normal theme.
 */
export function ChristmasProvider({ season, children }: { season: boolean; children: ReactNode }) {
  const [on, setOn] = useState(false);
  const [phase, setPhase] = useState<'idle' | 'cover' | 'reveal'>('idle');
  // which way the reveal runs: into christmas, or back to the normal world
  const [dir, setDir] = useState<'in' | 'out'>('in');
  // the atmosphere is decoration: mount it once the page is interactive, so it
  // never competes with hydration for the main thread
  const [stageReady, setStageReady] = useState(false);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    if (!season) {
      setOn(false);
      applyTheme(false);
      return;
    }
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(KEY);
    } catch {
      /* ignore */
    }
    if (stored === '1') {
      setOn(true);
      document.documentElement.setAttribute('data-xmas', '1');
      forceDark();
    }
    return () => {
      timers.current.forEach((t) => window.clearTimeout(t));
      timers.current = [];
    };
  }, [season]);

  useEffect(() => {
    if (!on) {
      setStageReady(false);
      return;
    }
    type IdleWin = Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    const w = window as IdleWin;
    let handle = 0;
    if (typeof w.requestIdleCallback === 'function') {
      handle = w.requestIdleCallback(() => setStageReady(true), { timeout: 1500 });
    } else {
      handle = window.setTimeout(() => setStageReady(true), 350);
    }
    return () => {
      if (typeof w.cancelIdleCallback === 'function') w.cancelIdleCallback(handle);
      window.clearTimeout(handle);
    };
  }, [on]);

  const nextRef = useRef(false);

  // the palette really changes here, on the timeline's beat, under the wave
  const swapNow = useCallback(() => {
    const next = nextRef.current;
    applyTheme(next);
    setOn(next);
    if (next) forceDark();
    else restoreTheme();
    play('theme');
  }, []);

  const finish = useCallback(() => setPhase('idle'), []);

  const toggle = useCallback(() => {
    if (!season || phase !== 'idle') return;
    const next = !on;
    const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      applyTheme(next);
      setOn(next);
      if (next) forceDark();
      else restoreTheme();
      play('theme');
      return;
    }
    // the door is a GSAP timeline (season-timeline.tsx): 2000ms in three
    // stages, and the theme variables swap at 900ms inside it
    nextRef.current = next;
    setDir(next ? 'in' : 'out');
    setPhase('cover');
  }, [on, phase, season]);


  const value = useMemo(() => ({ on, season, toggle, busy: phase !== 'idle' }), [on, season, toggle, phase]);

  return (
    <ChristmasContext.Provider value={value}>
      {children}
      {on && stageReady ? <ChristmasStage /> : null}
      {phase !== 'idle' ? <SeasonTimeline dir={dir} onSwap={swapNow} onDone={finish} /> : null}
    </ChristmasContext.Provider>
  );
}

/** The header control: only exists while the season is open. */
export function ChristmasToggle({ className = '' }: { className?: string }) {
  const { on, season, toggle, busy } = useChristmas();
  if (!season) return null;
  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={on}
      aria-label={on ? 'إطفاء مظهر الكريسماس' : 'تشغيل مظهر الكريسماس'}
      title={on ? 'إطفاء مظهر الكريسماس' : 'مظهر الكريسماس'}
      className={`kx-xmas-toggle ${on ? 'is-on' : ''} ${className}`}
    >
      <Snowflake className="h-[18px] w-[18px]" strokeWidth={1.6} />
    </button>
  );
}

/* ------------------------------------------------------------------ */
/*  Santa pulling the red carpet across the screen                      */
/* ------------------------------------------------------------------ */

function SantaFigure() {
  return (
    <svg viewBox="0 0 150 160" className="kx-santa-svg" role="img" aria-label="بابا نويل بيشد السجادة">
      <defs>
        <linearGradient id="coat" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8E2A38" />
          <stop offset="55%" stopColor="#6B1F2A" />
          <stop offset="100%" stopColor="#3F1018" />
        </linearGradient>
        <linearGradient id="fur" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E3DCE6" />
        </linearGradient>
        <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F6D68A" />
          <stop offset="50%" stopColor="#E8B54B" />
          <stop offset="100%" stopColor="#B98B2A" />
        </linearGradient>
      </defs>

      {/* rope to the carpet */}
      <path d="M112 58 C126 54 138 50 150 46" stroke="url(#gold)" strokeWidth="2.4" fill="none" strokeLinecap="round" />

      {/* back leg + boot */}
      <g className="kx-leg kx-leg-back">
        <rect x="84" y="96" width="13" height="34" rx="6" fill="#3F1018" />
        <path d="M82 126 h20 a5 5 0 0 1 5 5 v6 h-26 v-6 a5 5 0 0 1 1 -5 z" fill="#170C10" />
      </g>
      {/* front leg + boot */}
      <g className="kx-leg kx-leg-front">
        <rect x="96" y="96" width="13" height="34" rx="6" fill="url(#coat)" />
        <path d="M94 126 h20 a5 5 0 0 1 5 5 v6 h-26 v-6 a5 5 0 0 1 1 -5 z" fill="#22131A" />
      </g>

      {/* coat */}
      <path d="M76 52 q16 -6 30 0 q8 6 9 20 l3 30 q1 8 -7 8 h-30 q-8 0 -7 -8 l3 -30 q1 -14 9 -20 z" fill="url(#coat)" />
      {/* emerald scarf, the new palette's second colour */}
      <path d="M78 52 q14 7 28 0 l2 7 q-16 8 -32 0 z" fill="#0E5A3A" />
      {/* coat shading */}
      <path d="M104 54 q10 6 11 20 l3 30 q1 8 -7 8 h-6 l1 -58 z" fill="rgba(0,0,0,0.18)" />
      {/* fur hem */}
      <path d="M73 100 h41 q3 0 3 3 v6 q0 4 -4 4 h-39 q-4 0 -4 -4 v-6 q0 -3 3 -3 z" fill="url(#fur)" />
      {/* belt */}
      <rect x="73" y="82" width="44" height="11" rx="3" fill="#160B10" />
      <rect x="88" y="83" width="14" height="9" rx="2" fill="url(#gold)" />
      <rect x="92.5" y="83" width="5" height="9" rx="1.5" fill="#160B10" opacity="0.55" />

      {/* arm holding the rope */}
      <path d="M104 58 q10 2 12 10 q1 6 -4 7 q-6 1 -8 -5 z" fill="url(#coat)" />
      <circle cx="112" cy="58" r="6" fill="url(#fur)" />
      <circle cx="115" cy="57" r="5" fill="#F2C49B" />

      {/* head */}
      <circle cx="92" cy="38" r="16" fill="#F2C49B" />
      {/* beard */}
      <path d="M78 42 q2 16 14 16 q12 0 14 -16 q-6 8 -14 8 q-8 0 -14 -8 z" fill="url(#fur)" />
      {/* moustache */}
      <path d="M85 40 q7 5 14 0 q-3 6 -7 6 q-4 0 -7 -6 z" fill="url(#fur)" />
      {/* eye */}
      <circle cx="99" cy="35" r="1.9" fill="#2A1620" />
      {/* cheek */}
      <circle cx="87" cy="41" r="3.2" fill="#E8A07F" opacity="0.55" />

      {/* hat */}
      <path d="M78 28 q14 -6 28 -2 q6 3 4 7 q-14 -5 -32 -1 z" fill="url(#fur)" />
      <path d="M80 27 q10 -22 26 -20 q10 2 6 12 q-6 10 -32 8 z" fill="url(#coat)" />
      <circle cx="104" cy="10" r="6" fill="url(#fur)" />
      <path d="M79 28 q16 4 30 1" stroke="url(#gold)" strokeWidth="1.2" fill="none" opacity="0.7" />
    </svg>
  );
}

function SeasonReveal({ phase, dir }: { phase: 'cover' | 'reveal'; dir: 'in' | 'out' }) {
  return (
    <div
      className={`kx-reveal kx-reveal--${dir} ${phase === 'reveal' ? 'is-reveal' : ''}`}
      aria-hidden="true"
    >
      {/* the light that grows out of the character and carries the new palette */}
      <span className="kx-reveal-light" />
      {/* the character: comes in small and playful, holds while the light
          passes, then leaves as the new theme settles */}
      <span className="kx-reveal-char">
        <SantaFigure />
      </span>
      <span className="kx-reveal-sparks">
        {Array.from({ length: 9 }).map((_, i) => (
          <span key={i} style={{ ['--i' as string]: i }} />
        ))}
      </span>
    </div>
  );
}


/* ------------------------------------------------------------------ */
/*  Pieces that belong to a real element on the page                    */
/*  (wreath on the profile card and the settings door, snowman by the    */
/*  main action and the empty state, a small reindeer on the             */
/*  notifications and subject cards). Each one is anchored to its own    */
/*  element and only exists while that element is on screen.             */
/* ------------------------------------------------------------------ */


/* ------------------------------------------------------------------ */
/*  Ambient layers: string lights, falling snow, snow off the buttons   */
/* ------------------------------------------------------------------ */

function ChristmasStage() {
  const layerRef = useRef<HTMLDivElement>(null);
  // the canvas layer is the expensive half: it mounts on its own beat so the
  // velvet ground and the lights can paint first
  const [snowReady, setSnowReady] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setSnowReady(true), 700);
    return () => window.clearTimeout(t);
  }, []);
  const flakes = useMemo(
    () =>
      Array.from({ length: 22 }).map((_, i) => ({
        left: `${(i * 4.7 + ((i * 37) % 13)) % 100}%`,
        delay: `${(i % 11) * 0.9}s`,
        duration: `${9 + (i % 7) * 1.6}s`,
        size: 4 + (i % 4) * 2,
        drift: `${(i % 2 === 0 ? 1 : -1) * (8 + (i % 5) * 7)}px`,
        opacity: 0.35 + (i % 4) * 0.14,
      })),
    [],
  );

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let timer = 0;
    const spawn = () => {
      const candidates = Array.from(document.querySelectorAll<HTMLElement>('button, .btn-primary, .sand-sculpt')).filter((el) => {
        if (el.closest('.kx-santa-stage') || el.closest('nav')) return false;
        const r = el.getBoundingClientRect();
        const style = window.getComputedStyle(el);
        return r.width > 34 && r.height > 20 && r.bottom > 40 && r.top < window.innerHeight - 20 && style.visibility !== 'hidden' && style.opacity !== '0';
      });
      if (candidates.length === 0) return;
      const el = candidates[Math.floor(Math.random() * candidates.length)];
      const r = el.getBoundingClientRect();
      const star = document.createElement('span');
      star.className = 'kx-snow-star';
      star.style.left = `${r.left + 10 + Math.random() * Math.max(4, r.width - 20)}px`;
      star.style.top = `${r.bottom - 6}px`;
      star.style.setProperty('--drift', `${(Math.random() * 30 - 15).toFixed(1)}px`);
      star.style.setProperty('--spin', `${Math.random() > 0.5 ? 1 : -1}`);
      star.style.animationDuration = `${2800 + Math.random() * 2200}ms`;
      star.style.opacity = `${0.45 + Math.random() * 0.45}`;
      star.style.transform = `scale(${0.7 + Math.random() * 0.7})`;
      layer.appendChild(star);
      window.setTimeout(() => star.remove(), 5400);
    };
    const warm = window.setTimeout(() => { timer = window.setInterval(spawn, 950); }, 1600);
    return () => { window.clearTimeout(warm); window.clearInterval(timer); };
  }, []);

  return (
    <>
      <ChristmasBackground />
      {snowReady ? <SnowSystem /> : null}
      <div className="kx-xmas-lights" aria-hidden="true">
        {Array.from({ length: 14 }).map((_, i) => (
          <span key={i} style={{ ['--i' as string]: i }} />
        ))}
      </div>
      {/* the baubles are gone: the light string carries the top of the page on its own */}
      {/* the snowbank is dropped: full-bleed it only ever sat under the nav
          floor, and anywhere higher it covered content */}
      <div className="kx-xmas-snow" aria-hidden="true">
        {flakes.map((f, i) => (
          <span
            key={i}
            style={{
              left: f.left,
              width: f.size,
              height: f.size,
              animationDelay: f.delay,
              animationDuration: f.duration,
              opacity: f.opacity,
              ['--drift' as string]: f.drift,
            }}
          />
        ))}
      </div>
      <div ref={layerRef} className="kx-snow-layer" aria-hidden="true" />
    </>
  );
}
