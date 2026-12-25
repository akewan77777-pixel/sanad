'use client';

import { useEffect, useRef } from 'react';

/**
 * Snow, Canvas 2D only. Three depth layers: far flakes are small, slow, faint
 * and blurred; near flakes are bigger, faster and sharper. Every flake drifts
 * sideways on its own sine, rotates, and carries a slight opacity pulse.
 *
 * Cost control: the canvas is sized to the device pixel ratio (capped at 2),
 * the loop stops when the tab is hidden, density follows the screen width and
 * the device's memory, and a tap spawns a short burst without adding work for
 * the rest of the scene.
 */
type Flake = {
  x: number;
  y: number;
  r: number;
  vy: number;
  drift: number;
  phase: number;
  spin: number;
  angle: number;
  alpha: number;
  depth: number;
};

export function SnowSystem() {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const burstRef = useRef<{ x: number; y: number; t: number } | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reduce.matches) return;

    const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
    const lowEnd = memory <= 2 || window.innerWidth < 340;
    const dpr = Math.min(window.devicePixelRatio || 1, lowEnd ? 1.5 : 2);

    let w = window.innerWidth;
    let h = window.innerHeight;
    let flakes: Flake[] = [];
    let raf = 0;
    let running = true;

    const density = () => {
      const count = Math.round(w * (lowEnd ? 0.12 : 0.17));
      return Math.round(Math.min(lowEnd ? 70 : 115, Math.max(40, count)));
    };

    const make = (spread: boolean): Flake => {
      const depth = Math.random();
      const r = depth < 0.5 ? 1 + Math.random() * 1.2 : depth < 0.85 ? 1.9 + Math.random() * 1.4 : 3 + Math.random() * 2.2;
      return {
        x: Math.random() * w,
        y: spread ? Math.random() * h : -r * 4,
        r,
        vy: (0.25 + depth * 0.85) * (lowEnd ? 0.8 : 1),
        drift: 0.18 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.02,
        angle: Math.random() * Math.PI,
        alpha: 0.32 + depth * 0.55,
        depth,
      };
    };

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = density();
      if (flakes.length > n) flakes = flakes.slice(0, n);
      // fill in small batches: one burst of 115 paths is a visible stall on a
      // slow phone, three batches are not
      const fill = () => {
        for (let i = 0; i < 40 && flakes.length < n; i += 1) flakes.push(make(true));
        if (flakes.length < n) window.setTimeout(fill, 40);
      };
      fill();
    };

    const flakePath = (f: Flake) => {
      ctx.beginPath();
      for (let i = 0; i < 6; i += 1) {
        const a = f.angle + (i * Math.PI) / 3;
        const px = f.x + Math.cos(a) * f.r;
        const py = f.y + Math.sin(a) * f.r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    };

    let last = performance.now();
    let lastDraw = 0;
    const frame = (now: number) => {
      if (!running) return;
      const dt = Math.min(32, now - last);
      last = now;
      if (now - lastDraw < 30) {
        raf = requestAnimationFrame(frame);
        return;
      }
      lastDraw = now;
      const k = dt / 16.67;

      ctx.clearRect(0, 0, w, h);

      for (const f of flakes) {
        f.phase += 0.006 * k;
        f.y += f.vy * k;
        f.x += Math.sin(f.phase) * f.drift * k;
        f.angle += f.spin * k;
        if (f.y - f.r > h + 8) {
          Object.assign(f, make(false));
        }
        if (f.x < -12) f.x = w + 8;
        if (f.x > w + 12) f.x = -8;

        // a shadow blur per flake is the most expensive thing a 2D canvas can
        // do; depth is carried by alpha and size instead, which costs nothing
        const soft = f.depth < 0.5 ? 0.62 : f.depth < 0.85 ? 0.82 : 1;
        ctx.globalAlpha = f.alpha * soft * (0.75 + 0.25 * Math.sin(f.phase * 1.4));
        ctx.fillStyle = '#FBF7EE';
        flakePath(f);
        ctx.fill();
      }

      // touch burst: a short ring of small flakes that fade as they fall
      const burst = burstRef.current;
      if (burst) {
        const age = now - burst.t;
        if (age > 1100) {
          burstRef.current = null;
        } else {
          const p = age / 1100;
          const count = 12;
          for (let i = 0; i < count; i += 1) {
            const a = (i / count) * Math.PI * 2;
            const dist = 6 + p * 46;
            const x = burst.x + Math.cos(a) * dist;
            const y = burst.y + Math.sin(a) * dist + p * p * 26;
            const r = (1.6 + (i % 3) * 0.6) * (1 - p * 0.55);
            ctx.globalAlpha = (1 - p) * 0.85;
            ctx.shadowBlur = 0;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fillStyle = '#FBF7EE';
            ctx.fill();
          }
        }
      }

      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
      raf = window.requestAnimationFrame(frame);
    };

    const onPointer = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (target && target.closest('button, a[href], [role="button"], input, textarea, select')) return;
      burstRef.current = { x: e.clientX, y: e.clientY, t: performance.now() };
    };
    const onVisibility = () => {
      if (document.hidden) {
        running = false;
        window.cancelAnimationFrame(raf);
      } else if (!running) {
        running = true;
        last = performance.now();
        raf = window.requestAnimationFrame(frame);
      }
    };
    const onReduce = () => {
      if (reduce.matches) {
        running = false;
        window.cancelAnimationFrame(raf);
        ctx.clearRect(0, 0, w, h);
      }
    };

    resize();
    raf = window.requestAnimationFrame(frame);
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointerdown', onPointer, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    reduce.addEventListener('change', onReduce);

    return () => {
      running = false;
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('visibilitychange', onVisibility);
      reduce.removeEventListener('change', onReduce);
    };
  }, []);

  return <canvas ref={ref} className="kx-snow-canvas" aria-hidden="true" />;
}
