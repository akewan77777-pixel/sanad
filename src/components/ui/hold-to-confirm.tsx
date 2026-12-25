"use client";

/**
 * HoldToConfirm — vendored from Motion Brew
 * https://github.com/easiblu/motion-brew-components/blob/main/components/hold-to-confirm.tsx
 * https://motion-brew.com/components/hold-to-confirm
 *
 * MIT License, Copyright (c) 2026 Md Eftakher. Free for personal and commercial
 * use: copy it, change it, ship it. Kept here with its notice intact.
 *
 * Adapted for سند: CSS instead of a motion library, the app's own trash
 * mark instead of lucide, the app's colour family, and a right-to-left fill so
 * it reads correctly in Arabic. Behaviour is unchanged: press and hold to fill,
 * let go early and it springs back, hold to the end and it confirms.
 */

import * as React from "react";
import { cn } from "../../lib/utils";

/** A check that draws itself, stroke first — CSS only. */
function DrawnCheck() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5" aria-hidden>
      <path
        d="M20 6 9 17l-5-5"
        style={{
          strokeDasharray: 24,
          strokeDashoffset: 0,
          animation: 'kx-check-draw 0.35s ease-out 0.12s both',
        }}
      />
    </svg>
  );
}

/** Staggers a string in letter by letter — CSS animation-delay instead of a spring. */
function Letters({ children }: { children: React.ReactNode }) {
  if (typeof children !== "string") return <>{children}</>;
  return (
    <span aria-label={children} className="inline-flex">
      {Array.from(children).map((char, i) => (
        <span
          key={i}
          aria-hidden
          className="inline-block whitespace-pre"
          style={{ animation: `kx-letter-in .32s cubic-bezier(.22,1,.36,1) ${0.1 + i * 0.02}s both` }}
        >
          {char}
        </span>
      ))}
    </span>
  );
}

/** The app's own trash mark, so the control never looks bolted on. */
function TrashMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M4 7h16" />
      <path d="M9.5 7V5.4c0-.8.6-1.4 1.4-1.4h2.2c.8 0 1.4.6 1.4 1.4V7" />
      <path d="M6.2 7l.8 11.4c.05.9.8 1.6 1.7 1.6h6.6c.9 0 1.65-.7 1.7-1.6L17.8 7" />
      <path d="M10.3 11v5.4M13.7 11v5.4" />
    </svg>
  );
}

export interface HoldToConfirmProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children" | "onPointerDown" | "onPointerUp"> {
  children?: React.ReactNode;
  icon?: React.ReactNode;
  confirmedLabel?: React.ReactNode;
  duration?: number;
  resetAfter?: number;
  onConfirm?: () => void;
  fillClassName?: string;
}

export const HoldToConfirm = React.forwardRef<HTMLButtonElement, HoldToConfirmProps>(function HoldToConfirm(
  {
    children = "حذف",
    icon = <TrashMark className="h-3.5 w-3.5" />,
    confirmedLabel = "اتشال",
    duration = 900,
    resetAfter = 900,
    onConfirm,
    className,
    fillClassName,
    disabled,
    type = "button",
    onKeyDown,
    onKeyUp,
    onBlur,
    ...props
  },
  ref,
) {
  const [progress, setProgress] = React.useState(0);
  const [confirmed, setConfirmed] = React.useState(false);
  const raf = React.useRef<number | null>(null);
  const startedAt = React.useRef<number>(0);
  const fromValue = React.useRef<number>(0);
  const resetTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const label = (
    <>
      {icon}
      {children}
    </>
  );

  React.useEffect(
    () => () => {
      if (raf.current) cancelAnimationFrame(raf.current);
      if (resetTimer.current) clearTimeout(resetTimer.current);
    },
    [],
  );

  const run = (to: number, ms: number, done?: () => void) => {
    if (raf.current) cancelAnimationFrame(raf.current);
    startedAt.current = performance.now();
    fromValue.current = progress;
    const step = (now: number) => {
      const t = ms <= 0 ? 1 : Math.min(1, (now - startedAt.current) / ms);
      setProgress(fromValue.current + (to - fromValue.current) * t);
      if (t < 1) raf.current = requestAnimationFrame(step);
      else done?.();
    };
    raf.current = requestAnimationFrame(step);
  };

  const start = () => {
    if (disabled || confirmed) return;
    const remaining = (1 - progress) * duration;
    run(1, remaining, () => {
      setConfirmed(true);
      onConfirm?.();
      resetTimer.current = setTimeout(() => {
        setConfirmed(false);
        run(0, 260);
      }, resetAfter);
    });
  };

  const cancel = () => {
    if (confirmed || progress === 0) return;
    run(0, 260);
  };

  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled}
      aria-live="polite"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        start();
      }}
      onPointerUp={cancel}
      onPointerCancel={cancel}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if ((e.key === " " || e.key === "Enter") && !e.repeat) {
          e.preventDefault();
          start();
        }
      }}
      onKeyUp={(e) => {
        onKeyUp?.(e);
        if (e.key === " " || e.key === "Enter") cancel();
      }}
      onBlur={(e) => {
        onBlur?.(e);
        cancel();
      }}
      className={cn(
        "relative isolate inline-flex h-8 cursor-pointer select-none touch-none items-center justify-center gap-1.5 overflow-hidden rounded-full px-3 text-[11.5px]",
        "bg-tint/[0.05] text-ivory/50",
        "outline-none focus-visible:ring-2 focus-visible:ring-lime/40",
        "transition-[background-color,color,transform] duration-200",
        "active:scale-[0.97]",
        "disabled:pointer-events-none disabled:opacity-40",
        confirmed && ["bg-red-500/80 text-white", fillClassName],
        className,
      )}
      style={{ transform: confirmed ? 'scale(1.02)' : undefined }}
      {...props}
    >
      <span
        aria-hidden
        style={{ transform: `scaleX(${progress})`, transformOrigin: 'right' }}
        className={cn("absolute inset-0 -z-10 rounded-full bg-red-500/80", fillClassName)}
      />
      {/* Sizes the button from the hold label, so both states share one size. */}
      <span className="pointer-events-none inline-flex items-center gap-1.5 opacity-0">{label}</span>

      {confirmed ? (
        <span className="absolute inset-0 flex items-center justify-center gap-1.5 text-white" style={{ animation: 'kx-fade-in .18s ease-out both' }}>
          <DrawnCheck />
          <Letters>{confirmedLabel}</Letters>
        </span>
      ) : (
        <span className="absolute inset-0 flex items-center justify-center gap-1.5" style={{ animation: 'kx-fade-in .2s ease-out both' }}>
          {label}
          <span
            aria-hidden
            style={{ clipPath: `inset(0 0 0 ${(1 - progress) * 100}%)` }}
            className="absolute inset-0 flex items-center justify-center gap-1.5 text-white"
          >
            {label}
          </span>
        </span>
      )}
    </button>
  );
});
