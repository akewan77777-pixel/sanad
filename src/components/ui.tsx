'use client';

import type { ReactNode } from 'react';
import { cn } from '../lib/utils';

export function Alert({ tone = 'info', children }: { tone?: 'info' | 'success' | 'danger'; children: ReactNode }) {
  const tones = {
    info: 'border-lime/30 bg-lime/[0.07] text-ivory/85',
    success: 'border-emerald/30 bg-emerald/10 text-emerald-soft',
    danger: 'border-red-400/30 bg-red-500/10 text-red-200',
  } as const;
  return <div role="status" className={cn('rounded-xl border px-3.5 py-2.5 text-[12.5px] leading-6', tones[tone])}>{children}</div>;
}

export function EmptyState({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="glass gloss relative flex flex-col items-start gap-3 overflow-hidden rounded-[28px] px-6 py-10">
      <p className="font-display text-[16px] text-ivory">{title}</p>
      {body ? <p className="max-w-md text-[12.5px] leading-7 text-soft">{body}</p> : null}
      {action}
    </div>
  );
}

export function Progress({ value, className }: { value: number; className?: string }) {
  return (
    <div className={cn('h-[4px] w-full overflow-hidden rounded-full bg-tint/10', className)}>
      <div className="h-full rounded-full bg-lime shadow-[0_0_14px_1px_rgba(74,86,222,0.5)] transition-[width] duration-700 ease-signature" style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'gold' | 'emerald' | 'danger' }) {
  const tones = {
    neutral: 'border-tint/[0.12] text-ivory/65',
    gold: 'border-lime/45 bg-lime/[0.08] text-lime-ink',
    emerald: 'border-emerald/35 bg-emerald/12 text-emerald',
    danger: 'border-coral/40 bg-coral/12 text-coral',
  } as const;
  return <span className={cn('inline-flex items-center rounded-full border px-2.5 py-[3px] text-[10.5px] font-medium', tones[tone])}>{children}</span>;
}
