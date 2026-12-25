'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';
import { m, useReducedMotion } from '../motion-lite';
import { cn } from '../../lib/utils';

export type ChartDatum = Record<string, string | number>;

type ChartCtx = {
  data: ChartDatum[];
  xDataKey: string;
  max: number;
  hover: number | null;
  setHover: (i: number | null) => void;
  reduced: boolean | null;
};

const Ctx = createContext<ChartCtx | null>(null);

function useChart() {
  const c = useContext(Ctx);
  if (!c) throw new Error('BarChart parts must be rendered inside <BarChart>');
  return c;
}

function valueOf(datum: ChartDatum, xDataKey: string) {
  const keys = Object.keys(datum).filter((k) => k !== xDataKey);
  const key = keys.find((k) => typeof datum[k] === 'number') ?? keys[0];
  return Number(datum[key] ?? 0);
}

/** Plot area for one series. Bars grow in once, in a stagger, on transform only. */
export function BarChart({
  data,
  xDataKey,
  ariaLabel,
  aspectRatio = '2 / 1',
  className,
  children,
}: {
  data: ChartDatum[];
  xDataKey: string;
  ariaLabel: string;
  aspectRatio?: string;
  className?: string;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => valueOf(d, xDataKey)));

  return (
    <Ctx.Provider value={{ data, xDataKey, max, hover, setHover, reduced }}>
      <div className={cn('relative w-full', className)} style={{ aspectRatio }} role="img" aria-label={ariaLabel}>
        {children}
      </div>
    </Ctx.Provider>
  );
}

export function Grid({ horizontal = false, vertical = false }: { horizontal?: boolean; vertical?: boolean }) {
  const lines = [0.25, 0.5, 0.75, 1];
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 bottom-7">
      {horizontal
        ? lines.map((f) => (
            <span key={`h${f}`} className="absolute inset-x-0 h-px bg-tint/[0.07]" style={{ bottom: `${f * 100}%` }} />
          ))
        : null}
      {vertical ? <span className="absolute inset-y-0 start-0 w-px bg-tint/[0.07]" /> : null}
    </div>
  );
}

export function Bar({ dataKey, label }: { dataKey: string; label: string }) {
  const { data, xDataKey, max, hover, setHover, reduced } = useChart();
  return (
    <div className="absolute inset-x-0 top-0 bottom-7 flex items-end gap-1.5">
      {data.map((datum, i) => {
        const value = Number(datum[dataKey] ?? 0);
        const pct = Math.max(value > 0 ? 6 : 1.5, Math.round((value / max) * 100));
        const on = hover === i;
        return (
          <div
            key={`${datum[xDataKey]}-${i}`}
            className="relative flex h-full min-w-0 flex-1 items-end"
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(null)}
            tabIndex={0}
            role="presentation"
          >
            <m.div
              className={cn(
                'w-full origin-bottom rounded-t-[6px] bg-gradient-to-t from-lavender/35 to-lavender transition-opacity',
                on ? 'opacity-100' : 'opacity-90',
              )}
              style={{ height: `${pct}%` }}
              initial={reduced ? { scaleY: 1 } : { scaleY: 0 }}
              whileInView={{ scaleY: 1 }}
              viewport={{ once: true, margin: '0px 0px -10% 0px' }}
              transition={{ duration: reduced ? 0 : 0.5, delay: reduced ? 0 : i * 0.07, ease: [0.22, 1, 0.36, 1] }}
              aria-label={`${datum[xDataKey]}: ${value} ${label}`}
            />
            {value > 0 ? (
              <span className="num pointer-events-none absolute inset-x-0 -top-4 text-center text-[9.5px] leading-none text-ivory/40">
                {value}
              </span>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

export function BarXAxis() {
  const { data, xDataKey } = useChart();
  return (
    <div className="absolute inset-x-0 bottom-0 flex gap-1.5">
      {data.map((datum, i) => (
        <span
          key={`${datum[xDataKey]}-${i}`}
          className="num min-w-0 flex-1 truncate text-center text-[9px] leading-7 text-ivory/35"
        >
          {datum[xDataKey]}
        </span>
      ))}
    </div>
  );
}

export function ChartTooltip() {
  const { data, xDataKey, hover } = useChart();
  if (hover === null || !data[hover]) return null;
  const datum = data[hover];
  const value = valueOf(datum, xDataKey);
  const total = Math.max(1, data.length);
  return (
    <div
      className="pointer-events-none absolute top-0 z-10 -translate-y-full translate-x-1/2"
      style={{ right: `${((hover + 0.5) / total) * 100}%` }}
    >
      <div className="glass-strong whitespace-nowrap rounded-full px-2.5 py-1 text-[10.5px] text-ivory shadow-lg">
        <span className="num text-ivory/55">{String(datum[xDataKey])}</span>
        <span className="mx-1 text-ivory/25">·</span>
        <span className="num font-bold">{value}</span>
      </div>
    </div>
  );
}
