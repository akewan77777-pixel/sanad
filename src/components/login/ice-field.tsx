'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

type Props = {
  id?: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  show: boolean;
  onToggleShow: () => void;
  autoComplete?: string;
  /** True right after a failed sign-in: the field freezes over. */
  frozen?: boolean;
};

type Drop = { x: number; y: number; r: number; vy: number; sway: number; phase: number };

const rnd = (seed: number) => {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
};

/**
 * The password field behaves like glass in cold weather.
 * A failed sign-in freezes it over (frost spreading in from the edges, crystals,
 * cracks, a cold glow); the first keystroke afterwards melts it back to clear glass.
 */
export function IceField({ id = 'password', name = 'password', value, onChange, show, onToggleShow, autoComplete = 'current-password', frozen = false }: Props) {
  const wrap = useRef<HTMLDivElement | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const target = useRef(0);
  const frost = useRef(0);
  const drops = useRef<Drop[]>([]);
  const pulse = useRef(0);
  const running = useRef(false);
  const last = useRef(0);
  const [iced, setIced] = useState(false);
  const [light, setLight] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setLight(root.classList.contains('light'));
    sync();
    const mo = new MutationObserver(sync);
    mo.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => mo.disconnect();
  }, []);

  const frosty = useMemo(() => {
    const r = rnd(97531);
    return {
      dots: Array.from({ length: 130 }, () => ({ x: r(), y: r(), r1: r(), r2: r() })),
      crystals: Array.from({ length: 22 }, () => ({ x: r(), y: r(), r1: r(), edge: r() > 0.35 })),
      cracks: Array.from({ length: 8 }, () => ({
        x: r(),
        y: r(),
        pts: Array.from({ length: 4 }, () => ({ dx: r() * 2 - 1, dy: r() * 2 - 1 })),
      })),
    };
  }, []);

  // freeze when the parent reports a failed sign-in
  useEffect(() => {
    if (frozen) {
      target.current = 1;
      pulse.current = 1;
      start();
    }
  }, [frozen]);

  function start() {
    if (running.current) return;
    running.current = true;
    last.current = performance.now();
    requestAnimationFrame(frame);
  }

  function handleInput(next: string) {
    // the first keystroke after a failure melts the ice
    if (frost.current > 0.02 || target.current > 0.02) {
      target.current = 0;
      start();
    }
    onChange(next);
  }

  function frame(now: number) {
    const cv = canvas.current;
    const host = wrap.current;
    if (!cv || !host) {
      running.current = false;
      return;
    }
    const dt = Math.min(48, now - last.current) / 16.67;
    last.current = now;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = host.clientWidth;
    const H = host.clientHeight;
    if (!W || !H) {
      running.current = false;
      return;
    }
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
    }
    const ctx = cv.getContext('2d');
    if (!ctx) {
      running.current = false;
      return;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const light = document.documentElement.classList.contains('light');
    const tint = light
      ? { base: '176,214,240', edge: '96,158,205', flake: '58,124,178', crystal: '44,104,160', crack: '70,130,185', alpha: 1 }
      : { base: '214,238,255', edge: '188,226,255', flake: '234,248,255', crystal: '222,244,255', crack: '189,234,255', alpha: 1 };
    const prev = frost.current;
    // freezing is quick, melting is slower and uneven
    const rate = target.current > frost.current ? 0.075 : 0.038;
    frost.current += (target.current - frost.current) * Math.min(1, rate * dt);
    if (Math.abs(target.current - frost.current) < 0.004) frost.current = target.current;
    const f = frost.current;
    pulse.current = Math.max(0, pulse.current - 0.02 * dt);
    setIced(f > 0.12);

    // ---- layer 1: a milky ice sheet, denser at the edges (frost creeping inward)
    if (f > 0.01) {
      ctx.fillStyle = `rgba(${tint.base},${(light ? 0.55 : 0.3) * f})`;
      ctx.fillRect(0, 0, W, H);

      const edge = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.12, W / 2, H / 2, Math.max(W, H) * 0.62);
      edge.addColorStop(0, `rgba(${tint.edge},0)`);
      edge.addColorStop(0.62, `rgba(${tint.edge},${(light ? 0.3 : 0.22) * f})`);
      edge.addColorStop(1, `rgba(${tint.edge},${(light ? 0.62 : 0.46) * f})`);
      ctx.fillStyle = edge;
      ctx.fillRect(0, 0, W, H);

      // rim of frost hugging the glass edge
      ctx.strokeStyle = `rgba(${tint.crystal},${0.5 * f})`;
      ctx.lineWidth = 2.2;
      ctx.strokeRect(1.4, 1.4, W - 2.8, H - 2.8);

      for (const d of frosty.dots) {
        const a = f * (0.12 + 0.42 * d.r1);
        if (a < 0.02) continue;
        ctx.fillStyle = `rgba(${tint.flake},${a})`;
        ctx.beginPath();
        ctx.arc(d.x * W, d.y * H, 0.5 + 1.9 * d.r2, 0, Math.PI * 2);
        ctx.fill();
      }

      // ---- layer 2: ice crystals, denser and larger towards the edges
      ctx.lineCap = 'round';
      for (const c of frosty.crystals) {
        const size = (4 + 11 * c.r1) * f;
        if (size < 0.8) continue;
        const cx = c.x * W;
        const cy = c.edge ? (c.y > 0.5 ? H - 2 : 2) : c.y * H;
        ctx.strokeStyle = `rgba(${tint.crystal},${0.22 + 0.55 * f})`;
        ctx.lineWidth = 1.1;
        for (let k = 0; k < 3; k++) {
          const ang = (k * Math.PI) / 3 + c.r1;
          ctx.beginPath();
          ctx.moveTo(cx - Math.cos(ang) * size, cy - Math.sin(ang) * size);
          ctx.lineTo(cx + Math.cos(ang) * size, cy + Math.sin(ang) * size);
          ctx.stroke();
          // small side branches make it read as a crystal, not a plus sign
          const bx = cx + Math.cos(ang) * size * 0.6;
          const by = cy + Math.sin(ang) * size * 0.6;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + Math.cos(ang + 0.9) * size * 0.3, by + Math.sin(ang + 0.9) * size * 0.3);
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + Math.cos(ang - 0.9) * size * 0.3, by + Math.sin(ang - 0.9) * size * 0.3);
          ctx.stroke();
        }
      }

      // ---- layer 3: frozen glass cracks
      ctx.strokeStyle = `rgba(${tint.crack},${0.45 * f})`;
      ctx.lineWidth = 1.1;
      for (const c of frosty.cracks) {
        ctx.beginPath();
        let x = c.x * W;
        let y = c.y * H;
        ctx.moveTo(x, y);
        for (const p of c.pts) {
          x += p.dx * 22;
          y += p.dy * 14;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }

    // ---- layer 4: water droplets while the ice melts
    const melting = prev - f > 0.0015;
    if (melting && Math.random() < 0.55 * dt) {
      drops.current.push({
        x: Math.random() * W,
        y: Math.random() * H * 0.6,
        r: 1.1 + Math.random() * 1.9,
        vy: 0.25 + Math.random() * 0.75,
        sway: 0.4 + Math.random() * 1.2,
        phase: Math.random() * Math.PI * 2,
      });
    }
    if (drops.current.length) {
      for (const d of drops.current) {
        d.y += d.vy * dt;
        d.phase += 0.05 * dt;
        d.x += Math.sin(d.phase) * d.sway * 0.3 * dt;
        const grd = ctx.createRadialGradient(d.x - d.r * 0.3, d.y - d.r * 0.3, 0.2, d.x, d.y, d.r * 1.6);
        grd.addColorStop(0, 'rgba(255,255,255,0.75)');
        grd.addColorStop(0.5, 'rgba(234,248,255,0.34)');
        grd.addColorStop(1, 'rgba(139,223,255,0)');
        ctx.fillStyle = grd;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      drops.current = drops.current.filter((d) => d.y < H + 8);
    }

    const settled = Math.abs(target.current - f) < 0.002 && drops.current.length === 0 && pulse.current < 0.01;
    if (settled) {
      running.current = false;
      return;
    }
    requestAnimationFrame(frame);
  }

  const glow = iced
    ? '0 0 0 1px rgba(189,234,255,0.5), 0 0 30px -6px rgba(140,192,255,0.6), inset 0 1px 0 rgba(255,255,255,0.35)'
    : '0 0 0 1px rgba(255,255,255,0.14), inset 0 1px 0 rgba(255,255,255,0.12)';

  return (
    <div
      ref={wrap}
      className="ice-field relative overflow-hidden rounded-2xl border border-white/15 bg-[rgba(20,16,42,0.55)] transition-[box-shadow,border-color] duration-500"
      style={{ boxShadow: glow }}
    >
      <canvas ref={canvas} className="pointer-events-none absolute inset-0 z-[1] h-full w-full" aria-hidden="true" />
      <input
        id={id}
        name={name}
        type={show ? 'text' : 'password'}
        value={value}
        onChange={(e) => handleInput(e.target.value)}
        autoComplete={autoComplete}
        placeholder="••••••••"
        required
        className="relative z-[2] h-12 w-full bg-transparent px-3 pl-12 text-[15px] tracking-[0.18em] placeholder:text-white/35 focus:outline-none"
        style={
          iced
            ? { color: light ? '#0B2A44' : '#0A2036', textShadow: '0 1px 0 rgba(255,255,255,0.85), 0 0 6px rgba(255,255,255,0.65)', caretColor: '#0B2A44' }
            : undefined
        }
      />
      <button
        type="button"
        onClick={onToggleShow}
        aria-label={show ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
        className="absolute inset-y-0 left-0 z-[3] flex w-12 items-center justify-center text-white/50 transition-colors hover:text-white"
      >
        {show ? (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
            <path d="M3 3l18 18" />
            <path d="M10.6 6.1A9.7 9.7 0 0121 12a10.6 10.6 0 01-3.2 3.9M6.4 6.6A10.4 10.4 0 003 12a9.7 9.7 0 009 5.4 9.6 9.6 0 003-.5" />
          </svg>
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
            <path d="M3 12s3.4-6 9-6 9 6 9 6-3.4 6-9 6-9-6-9-6z" />
            <circle cx="12" cy="12" r="2.6" />
          </svg>
        )}
      </button>
    </div>
  );
}
