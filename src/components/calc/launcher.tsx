'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { createPortal } from 'react-dom';
import { AnimatePresence, m, useMotionValue } from '../motion-lite';
import { CalcMark } from './calc-mark';
import { Calculator } from './calculator';
import { useChristmas } from '../christmas/christmas';

/** Pages where a floating button would sit over something that matters. */
const HIDE_ON = [/^\/library\/[^/]+$/, /^\/exams\/[^/]+\/attempt\//, /^\/exams\/[^/]+\/result\//, /^\/videos\/[^/]+$/, /^\/me$/];

const SIZE = 44;
/** In Christmas mode the launcher wears the snowman and reads bigger. */
const XMAS_SIZE = 62;
const EDGE = 10;
const NAV_SPACE = 156;
const KEY = 'kewex:calc:pos';

type Pos = { x: number; y: number };

function clamp(pos: Pos, size = SIZE): Pos {
  const maxX = Math.max(EDGE, window.innerWidth - size - EDGE);
  const maxY = Math.max(EDGE, window.innerHeight - NAV_SPACE - size);
  return { x: Math.min(Math.max(EDGE, pos.x), maxX), y: Math.min(Math.max(EDGE, pos.y), maxY) };
}

function defaultPos(size = SIZE): Pos {
  return {
    x: Math.max(EDGE, window.innerWidth - size - 16),
    y: Math.max(EDGE, window.innerHeight - NAV_SPACE - size),
  };
}

export function CalcLauncher() {
  const pathname = usePathname();
  const { on: xmas } = useChristmas();
  const size = xmas ? XMAS_SIZE : SIZE;
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [keyboard, setKeyboard] = useState(false);
  const [pos, setPos] = useState<Pos | null>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const openedAt = useRef(0);
  const drag = useRef<{ startX: number; startY: number; originX: number; originY: number; moved: boolean } | null>(null);
  const hidden = HIDE_ON.some((re) => re.test(pathname));

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    let saved: Pos | null = null;
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const p = JSON.parse(raw) as Pos;
        if (Number.isFinite(p.x) && Number.isFinite(p.y)) saved = p;
      }
    } catch {}
    const start = clamp(saved ?? defaultPos(size), size);
    setPos(start);
    mx.set(start.x);
    my.set(start.y);
  }, [mx, my]);

  // a phone keyboard shrinks the visual viewport: step aside instead of covering the nav
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const onResize = () => {
      setKeyboard(vv.height < window.innerHeight - 140);
      setPos((p) => {
        if (!p) return p;
        const c = clamp(p, size);
        mx.set(c.x);
        my.set(c.y);
        return c;
      });
    };
    vv.addEventListener('resize', onResize);
    onResize();
    return () => vv.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const onResize = () =>
      setPos((p) => {
        if (!p) return p;
        const c = clamp(p, size);
        mx.set(c.x);
        my.set(c.y);
        return c;
      });
    onResize();
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, [size]);

  useEffect(() => {
    if (hidden) setOpen(false);
  }, [hidden]);

  const save = useCallback((next: Pos) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {}
  }, []);

  if (hidden) return null;

  return (
    <>
      <AnimatePresence>
        {pos && !open && !keyboard ? (
          <m.button
            key="calc-button"
            type="button"
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            onPointerDown={(event: any) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              drag.current = {
                startX: event.clientX,
                startY: event.clientY,
                originX: mx.get(),
                originY: my.get(),
                moved: false,
              };
            }}
            onPointerMove={(event: any) => {
              const d = drag.current;
              if (!d) return;
              const dx = event.clientX - d.startX;
              const dy = event.clientY - d.startY;
              if (!d.moved && Math.abs(dx) + Math.abs(dy) > 7) d.moved = true;
              if (!d.moved) return;
              const next = clamp({ x: d.originX + dx, y: d.originY + dy }, size);
              mx.set(next.x);
              my.set(next.y);
            }}
            onPointerUp={() => {
              const d = drag.current;
              drag.current = null;
              if (!d) return;
              const next = clamp({ x: mx.get(), y: my.get() }, size);
              mx.set(next.x);
              my.set(next.y);
              setPos(next);
              save(next);
              if (!d.moved) {
                openedAt.current = Date.now();
                setOpen(true);
              }
            }}
            onPointerCancel={() => {
              drag.current = null;
            }}
            aria-label="الحاسبة"
            style={{ x: mx, y: my, left: 0, top: 0, width: size, height: size }}
            className="calc-float fixed z-40 grid place-items-center"
          >
            <span className="calc-mark-lit pointer-events-none">
              {xmas ? <SnowmanIcon size={size} /> : <CalcMark size={size} />}
            </span>
          </m.button>
        ) : null}
      </AnimatePresence>

      {mounted
        ? createPortal(
            <AnimatePresence>
              {open ? (
                <>
                  <m.button
                    key="scrim"
                    type="button"
                    aria-label="إغلاق"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.14 }}
                    onClick={() => {
                      // the same tap that opened the sheet must not close it
                      if (Date.now() - openedAt.current < 450) return;
                      setOpen(false);
                    }}
                    className="fixed inset-0 z-40 cursor-default bg-black/55"
                  />
                  <m.div
                    key="sheet"
                    initial={{ y: '100%' }}
                    animate={{ y: 0 }}
                    exit={{ y: '100%' }}
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    drag="y"
                    dragConstraints={{ top: 0, bottom: 0 }}
                    dragElastic={{ top: 0, bottom: 0.4 }}
                    onDragEnd={(_: any, info: any) => {
                      if (info.offset.y > 90) setOpen(false);
                    }}
                    className="glass-strong fixed inset-x-0 bottom-0 z-50 overflow-hidden rounded-t-[26px] shadow-[0_-30px_80px_-40px_rgba(0,0,0,0.9)] will-change-transform"
                    style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
                  >
                    <Calculator onClose={() => setOpen(false)} />
                  </m.div>
                </>
              ) : null}
            </AnimatePresence>,
            document.body,
          )
        : null}
    </>
  );
}

/**
 * The snowman that rides the floating launcher in Christmas mode: snow, a
 * gold scarf, an evergreen hat, twig arms. An icon, not a model.
 */
function SnowmanIcon({ size = 62 }: { size?: number }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
      <defs>
        <radialGradient id="kxSnowBody" cx="36%" cy="26%" r="72%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="62%" stopColor="#EDF3F6" />
          <stop offset="100%" stopColor="#C3D3DA" />
        </radialGradient>
        <radialGradient id="kxSnowHead" cx="34%" cy="24%" r="76%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="70%" stopColor="#EEF4F7" />
          <stop offset="100%" stopColor="#CBD9DF" />
        </radialGradient>
      </defs>
      <ellipse cx="32" cy="59" rx="14" ry="2.6" fill="#0A1512" opacity="0.35" />
      {/* twig arms */}
      <path d="M21 33 L10 26 M12.5 27.5 L10 22.5 M12.5 27.5 L8 29" stroke="#7A5433" strokeWidth="1.6" strokeLinecap="round" fill="none" />
      <path d="M43 33 L54 26 M51.5 27.5 L54 22.5 M51.5 27.5 L56 29" stroke="#7A5433" strokeWidth="1.6" strokeLinecap="round" fill="none" />
      {/* body */}
      <circle cx="32" cy="47" r="12.4" fill="url(#kxSnowBody)" />
      <circle cx="32" cy="30.5" r="9.2" fill="url(#kxSnowBody)" />
      <circle cx="32" cy="17" r="7.4" fill="url(#kxSnowHead)" />
      {/* buttons */}
      <circle cx="32" cy="27" r="1.05" fill="#152A22" />
      <circle cx="32" cy="31" r="1.05" fill="#152A22" />
      <circle cx="32" cy="43" r="1.15" fill="#152A22" />
      <circle cx="32" cy="48.5" r="1.15" fill="#152A22" />
      {/* face */}
      <circle cx="29.3" cy="15.6" r="1.15" fill="#152A22" />
      <circle cx="34.7" cy="15.6" r="1.15" fill="#152A22" />
      <path d="M32 17.6 L38.4 18.9 L32 20.2 Z" fill="#E07A2F" />
      <path d="M29.6 21.4 Q32 22.9 34.4 21.4" stroke="#152A22" strokeWidth="1" fill="none" strokeLinecap="round" />
      {/* scarf */}
      <path d="M24.4 22.6 Q32 26.6 39.6 22.6 L39.2 25.6 Q32 29.4 24.8 25.6 Z" fill="#E8B54B" />
      <path d="M35.4 26.4 L37.8 33.4 L34.2 34.2 L32.6 27.6 Z" fill="#D9A63F" />
      <path d="M24.4 22.6 Q32 26.6 39.6 22.6" stroke="#F6D68A" strokeWidth="0.9" fill="none" opacity="0.8" />
      {/* hat */}
      <path d="M26.2 10.2 L26.2 4.4 Q26.2 2.6 28 2.6 L36 2.6 Q37.8 2.6 37.8 4.4 L37.8 10.2 Z" fill="#123A2A" />
      <rect x="24.4" y="9.4" width="15.2" height="3.2" rx="1.6" fill="#0E2C20" />
      <rect x="26.2" y="7.2" width="11.6" height="2.2" fill="#E8B54B" />
    </svg>
  );
}
