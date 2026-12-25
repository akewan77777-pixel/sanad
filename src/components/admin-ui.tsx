import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { cn } from '../lib/utils';

const base =
  'h-11 w-full min-w-0 max-w-full rounded-2xl bg-tint/[0.06] px-4 text-[13px] text-ivory placeholder:text-ivory/35 focus:bg-tint/[0.09] focus:outline-none';

export function AInput({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(base, className)} {...props} />;
}

export function ATextarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(base, 'h-auto py-2 leading-7', className)} {...props} />;
}

export function ASelect({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  // a chevron, so a dropdown never reads as an empty text box
  return (
    <span className="relative block">
      <select className={cn(base, 'appearance-none pe-9', className)} {...props}>
        {children}
      </select>
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ivory/45"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M6 9l6 6 6-6" />
      </svg>
    </span>
  );
}

export function ALabel({ children, hint }: { children: ReactNode; hint?: string }) {
  return (
    <span className="mb-1.5 flex items-baseline justify-between">
      <span className="text-[11.5px] text-ivory/60">{children}</span>
      {hint ? <span className="text-[10px] text-ivory/35">{hint}</span> : null}
    </span>
  );
}

export function ACard({ title, subtitle, children, className }: { title?: string; subtitle?: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn('glass gloss relative overflow-hidden rounded-[26px] p-4 sm:p-5', className)}>
      {title ? (
        <header className="mb-4">
          <h2 className="font-display text-[16.5px] font-black text-ivory">{title}</h2>
          {subtitle ? <p className="mt-1 text-[11.5px] text-ivory/45">{subtitle}</p> : null}
        </header>
      ) : null}
      {children}
    </section>
  );
}

export function APrimary({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <button type="submit" className={cn('btn-primary inline-flex h-11 items-center rounded-full px-5 text-[12.5px] font-bold text-ivory transition-transform hover:scale-[1.02]', className)}>
      {children}
    </button>
  );
}

export function ADanger({ children }: { children: ReactNode }) {
  return (
    <button type="submit" className="inline-flex h-8 items-center rounded-full bg-red-500/10 px-3 text-[11.5px] text-red-700 transition-colors hover:bg-red-500/15 dark:text-red-300">
      {children}
    </button>
  );
}

export function AdminHeading({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <header className="flex flex-col gap-5 pb-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="heading-glow font-display text-[clamp(2rem,8vw,2.8rem)] font-black leading-[1.14] tracking-[-0.02em] text-ivory">{title}</h1>
          {subtitle ? <p className="mt-2 text-[12.5px] leading-7 text-ivory/60">{subtitle}</p> : null}
        </div>
        {action}
      </div>
      <div className="band" aria-hidden="true" />
    </header>
  );
}
