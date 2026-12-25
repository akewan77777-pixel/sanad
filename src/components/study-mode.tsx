'use client';

import { useEffect, useState } from 'react';
import { Timer } from './icons/Timer';

const KEY = 'kewex:study';
const EVT = 'kewex:study-change';

function read(): number | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const at = Number(raw);
    return Number.isFinite(at) && at > 0 ? at : null;
  } catch {
    return null;
  }
}

function write(at: number | null) {
  try {
    if (at) window.localStorage.setItem(KEY, String(at));
    else window.localStorage.removeItem(KEY);
  } catch {
    /* private mode */
  }
  window.dispatchEvent(new Event(EVT));
}

export function startStudy() {
  write(Date.now());
}

export function stopStudy() {
  write(null);
}

function clock(total: number) {
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

/**
 * The running study timer. It lives in the shell so the count survives moving
 * between pages, and it reads its start from localStorage so a reload, or the
 * phone locking while he reads, never resets it.
 */
export function StudyModeHost() {
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    setStartedAt(read());
    const sync = () => setStartedAt(read());
    window.addEventListener(EVT, sync);
    window.addEventListener('storage', sync);
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => {
      window.removeEventListener(EVT, sync);
      window.removeEventListener('storage', sync);
      window.clearInterval(id);
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (startedAt) root.dataset.study = '1';
    else delete root.dataset.study;
  }, [startedAt]);

  if (!startedAt) return null;
  const elapsed = Math.max(0, Math.floor((now - startedAt) / 1000));

  return (
    <div className="kx-study-chip fixed inset-x-0 bottom-[calc(1.1rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-4">
      <div className="glass-strong kx-glass kx-glass-strong flex items-center gap-2.5 rounded-full py-2 pe-2 ps-3.5">
        <span className="kx-study-dot" aria-hidden="true" />
        <span className="text-[11px] text-ivory/55">مذاكرة</span>
        <span className="num text-[14px] font-bold tabular-nums text-ivory" dir="ltr">{clock(elapsed)}</span>
        <button
          type="button"
          onClick={stopStudy}
          className="rounded-full bg-tint/[0.12] px-3 py-1.5 text-[11.5px] font-semibold text-ivory/85"
        >
          إنهاء
        </button>
      </div>
    </div>
  );
}

export function StudyModeToggle({ className = '' }: { className?: string }) {
  const [on, setOn] = useState(false);

  useEffect(() => {
    setOn(read() !== null);
    const sync = () => setOn(read() !== null);
    window.addEventListener(EVT, sync);
    return () => window.removeEventListener(EVT, sync);
  }, []);

  return (
    <button
      type="button"
      onClick={() => (on ? stopStudy() : startStudy())}
      aria-pressed={on}
      className={`inline-flex h-10 items-center gap-2 rounded-2xl border px-3.5 text-[12.5px] transition-colors ${
        on ? 'border-lime bg-lime/15 text-lime-ink' : 'border-tint/15 text-ivory/70 hover:border-lime dark:border-ivory/20 dark:text-ivory/70'
      } ${className}`}
    >
      <Timer className="h-4 w-4" strokeWidth={1.7} />
      {on ? 'قفل المذاكرة' : 'وضع مذاكرة'}
    </button>
  );
}
