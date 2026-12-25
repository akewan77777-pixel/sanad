'use client';

/**
 * حركة خفيفة بدل framer-motion: نفس الشكل اللي المكوّنات بتستعمله
 * (initial / animate / exit / transition / whileHover / whileTap / variants)
 * لكن بتتنفّذ بـCSS transitions بدل مكتبة جافاسكريبت كاملة.
 *
 * الهدف: نفس الإحساس الناعم عند اللمس، من غير ~100 كيلو جافاسكريبت.
 */
import React, { createElement, forwardRef, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';

type AnyProps = Record<string, any>;

const DEFAULT_DUR = 0.35;

function dur(t: any): number {
  if (!t) return DEFAULT_DUR;
  if (typeof t === 'number') return t;
  if (typeof t.duration === 'number') return t.duration;
  return DEFAULT_DUR;
}

function ease(t: any): string {
  const e = t && typeof t === 'object' ? t.ease : undefined;
  if (Array.isArray(e) && e.length === 4) return `cubic-bezier(${e.join(',')})`;
  if (typeof e === 'string') {
    if (e === 'linear') return 'linear';
    if (e === 'easeIn') return 'cubic-bezier(0.4,0,1,1)';
    if (e === 'easeOut') return 'cubic-bezier(0,0,0.2,1)';
    if (e === 'easeInOut') return 'cubic-bezier(0.4,0,0.2,1)';
    return 'cubic-bezier(0.22,0.61,0.36,1)';
  }
  return 'cubic-bezier(0.22,0.61,0.36,1)';
}

/** بيحوّل قيم framer (opacity/scale/x/y/rotate/height) لستايل CSS. */
function toStyle(v: any): CSSProperties {
  if (!v || typeof v !== 'object') return {};
  const out: CSSProperties = {};
  const tf: string[] = [];
  if (v.opacity !== undefined) out.opacity = v.opacity;
  if (v.scale !== undefined) tf.push(`scale(${v.scale})`);
  if (v.scaleX !== undefined) tf.push(`scaleX(${v.scaleX})`);
  if (v.scaleY !== undefined) tf.push(`scaleY(${v.scaleY})`);
  const x = v.x ?? v.translateX;
  const y = v.y ?? v.translateY;
  if (x !== undefined) tf.push(`translateX(${typeof x === 'number' ? `${x}px` : x})`);
  if (y !== undefined) tf.push(`translateY(${typeof y === 'number' ? `${y}px` : y})`);
  if (v.rotate !== undefined) tf.push(`rotate(${typeof v.rotate === 'number' ? `${v.rotate}deg` : v.rotate})`);
  if (v.filter !== undefined) out.filter = v.filter;
  if (tf.length) out.transform = tf.join(' ');
  if (v.height !== undefined) out.height = v.height;
  if (v.width !== undefined) out.width = v.width;
  return out;
}

const cache = new Map<string, any>();

const tags = [
  'div', 'span', 'p', 'section', 'article', 'ul', 'ol', 'li', 'a', 'button',
  'h1', 'h2', 'h3', 'h4', 'img', 'form', 'label', 'nav', 'header', 'footer',
  'svg', 'path', 'circle', 'rect', 'g', 'main', 'figure', 'figcaption', 'strong', 'em',
];

export const m: Record<string, any> = {};
for (const t of tags) {
  // كل تاج بيتعمل مرة واحدة
  Object.defineProperty(m, t, {
    enumerable: true,
    get() {
      if (!cache.has(t)) cache.set(t, makeMotion(t));
      return cache.get(t);
    },
  });
}

function makeMotion(tag: string) {
  return forwardRef<any, AnyProps>(function MotionEl(props, ref) {
    const {
      initial, animate, exit, transition, whileHover, whileTap, variants,
      layout, layoutId, layoutDependency, drag, dragConstraints, dragElastic, dragMomentum,
      onAnimationStart, onAnimationComplete, transformTemplate, custom, viewport, whileInView,
      style, children, ...rest
    } = props;
    const [hovered, setHovered] = useState(false);
    const [pressed, setPressed] = useState(false);
    const [entered, setEntered] = useState(() => !initial);

    useEffect(() => {
      if (entered) return;
      const id = requestAnimationFrame(() => setEntered(true));
      return () => cancelAnimationFrame(id);
    }, [entered]);

    const resolve = (v: any) => (typeof v === 'string' && variants ? variants[v] : v);
    const anim = resolve(animate);
    const hov = resolve(whileHover);
    const tap = resolve(whileTap);

    let target: any = entered ? anim : resolve(initial);
    if (entered && pressed && tap) target = { ...(anim || {}), ...(tap || {}) };
    else if (entered && hovered && hov) target = { ...(anim || {}), ...(hov || {}) };

    const d = dur(transition);
    const e = ease(transition);
    const delay = transition && typeof transition === 'object' && typeof transition.delay === 'number' ? transition.delay : 0;

    const css: CSSProperties = {
      ...toStyle(target),
      ...(style as CSSProperties),
      transition: `opacity ${d}s ${e} ${delay}s, transform ${d}s ${e} ${delay}s, height ${d}s ${e} ${delay}s, filter ${d}s ${e} ${delay}s`,
      willChange: 'opacity, transform',
    };

    return createElement(
      tag,
      {
        ...rest,
        ref,
        style: css,
        onMouseEnter: (ev: any) => { if (hov) setHovered(true); rest.onMouseEnter?.(ev); },
        onMouseLeave: (ev: any) => { if (hov) setHovered(false); rest.onMouseLeave?.(ev); },
        onPointerDown: (ev: any) => { if (tap) setPressed(true); rest.onPointerDown?.(ev); },
        onPointerUp: (ev: any) => { if (tap) setPressed(false); rest.onPointerUp?.(ev); },
        onPointerCancel: (ev: any) => { if (tap) setPressed(false); rest.onPointerCancel?.(ev); },
      },
      children,
    );
  });
}

/**
 * AnimatePresence: بيسيب العنصر اللي بيتشال في الشجرة لمدة خروجه
 * (نفس مدة transition) وبيطبق عليه ستايل exit، وبعدها بيشيله.
 */
export function AnimatePresence({
  children,
  mode,
  initial: presenceInitial,
}: {
  children?: React.ReactNode;
  mode?: 'sync' | 'wait' | 'popLayout';
  initial?: boolean;
}) {
  const [exiting, setExiting] = useState<{ key: string; node: React.ReactNode; ms: number }[]>([]);
  const prev = useRef<Map<string, React.ReactNode>>(new Map());

  const items = useMemo(() => {
    const out: { key: string; node: React.ReactNode }[] = [];
    let i = 0;
    React.Children.forEach(children, (child) => {
      if (!React.isValidElement(child)) return;
      const key = String((child.key as string) ?? `idx-${i}`);
      out.push({ key, node: child });
      i += 1;
    });
    return out;
  }, [children]);

  useEffect(() => {
    const now = new Map(items.map((it) => [it.key, it.node] as const));
    const gone: { key: string; node: React.ReactNode; ms: number }[] = [];
    prev.current.forEach((node, key) => {
      if (!now.has(key) && React.isValidElement(node)) {
        const props = (node as any).props || {};
        const ms = dur(props.transition) * 1000 + (props.transition?.delay ? props.transition.delay * 1000 : 0);
        gone.push({ key, node, ms });
      }
    });
    prev.current = now;
    if (gone.length) {
      setExiting((cur) => [...cur, ...gone]);
      const timers = gone.map((g) =>
        setTimeout(() => setExiting((cur) => cur.filter((x) => x.key !== g.key)), Math.max(g.ms, 1)),
      );
      return () => timers.forEach(clearTimeout);
    }
  }, [items]);

  return (
    <>
      {items.map((it) => it.node)}
      {exiting.map((ex) => {
        const el = ex.node as React.ReactElement<any>;
        const exit = el.props?.exit;
        if (!exit) return null;
        return React.cloneElement(el, {
          key: `exit-${ex.key}`,
          animate: typeof exit === 'string' ? exit : exit,
          style: { ...(el.props?.style || {}), pointerEvents: 'none' },
        });
      })}
    </>
  );
}

export function useMotionValue(initial: number) {
  const ref = useRef(initial);
  const listeners = useRef<((v: number) => void)[]>([]);
  return {
    get: () => ref.current,
    set: (v: number) => { ref.current = v; listeners.current.forEach((f) => f(v)); },
    on: (evt: string, cb: (v: number) => void) => { listeners.current.push(cb); return () => { listeners.current = listeners.current.filter((f) => f !== cb); }; },
  };
}

export function useTransform(value: any, fn: (v: number) => any) {
  const [out, setOut] = useState(() => fn(value?.get?.() ?? 0));
  useEffect(() => {
    if (!value?.on) return;
    const off = value.on('change', (v: number) => setOut(fn(v)));
    return () => off?.();
  }, [value, fn]);
  return out;
}

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const on = () => setReduced(mq.matches);
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, []);
  return reduced;
}

/** بدائل بسيطة لو المكوّن بيستوردها من framer. */
export const domAnimation = {};
export function LazyMotion({ children }: { children?: React.ReactNode; features?: any; strict?: boolean }) {
  return <>{children}</>;
}
export function MotionConfig({ children }: { children?: React.ReactNode; reducedMotion?: string }) {
  return <>{children}</>;
}
