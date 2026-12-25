'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { HoldToConfirm } from './ui/hold-to-confirm';

/**
 * Delete, felt in the item itself.
 *
 * The button is a quiet inline label, not a pill. Pressing it collapses the row
 * it lives in — the row leaves its place instead of a badge appearing over the
 * page — and a slim undo line takes the row's place. The server action runs only
 * when the undo window ends, so «تراجع» means nothing was ever removed.
 */

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const COLLAPSE_MS = 280;

export type AnimatedDeleteButtonProps = {
  /** Idle label, e.g. «حذف الاختبار». */
  label?: string;
  deletedLabel?: string;
  undoLabel?: string;
  /** Server action to run when the confirmation window ends. */
  action?: (formData: FormData) => Promise<void> | void;
  /** Alternative to `action` for client-side handlers. */
  onConfirm?: () => void | Promise<void>;
  /** Extra form fields merged into the submitted FormData. */
  payload?: Record<string, string>;
  /** Requires the named input (inside the nearest form) to equal `expected` (or «حذف») before deleting. */
  requireInput?: { name: string; expected: string };
  holdMs?: number;
  className?: string;
};

function TrashIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
      <path d="M4 7h16" />
      <path d="M9.5 7V5.4c0-.8.6-1.4 1.4-1.4h2.2c.8 0 1.4.6 1.4 1.4V7" />
      <path d="M6.2 7l.8 11.4c.05.9.8 1.6 1.7 1.6h6.6c.9 0 1.65-.7 1.7-1.6L17.8 7" />
      <path d="M10.3 11v5.4M13.7 11v5.4" />
    </svg>
  );
}

export function AnimatedDeleteButton({
  label = 'حذف',
  deletedLabel = 'اتشال',
  undoLabel = 'تراجع',
  action,
  onConfirm,
  payload,
  requireInput,
  holdMs = 5000,
  className,
}: AnimatedDeleteButtonProps) {
  const [phase, setPhase] = useState<'idle' | 'gone' | 'error'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [anchor, setAnchor] = useState<{ top: number; left: number; right: number } | null>(null);
  const [mounted, setMounted] = useState(false);
  const boxRef = useRef<HTMLSpanElement | null>(null);
  const rowRef = useRef<HTMLElement | null>(null);
  const savedStyle = useRef<{ css: string; hadStyle: boolean } | null>(null);
  const timer = useRef<number | null>(null);
  const pending = useRef<null | (() => void)>(null);
  const alive = useRef(true);

  useEffect(() => {
    setMounted(true);
    // Leaving the page inside the window still deletes: the press said delete,
    // and only the undo line may take it back. That is a real navigation or a
    // closed tab — never a re-render, which used to fire the delete at once.
    const onLeave = () => {
      const flush = pending.current;
      pending.current = null;
      if (flush) flush();
    };
    window.addEventListener('pagehide', onLeave);
    return () => {
      alive.current = false;
      window.removeEventListener('pagehide', onLeave);
      if (timer.current) window.clearTimeout(timer.current);
      timer.current = null;
      // a React unmount is not a navigation: drop the pending delete, keep the row
      pending.current = null;
    };
  }, []);

  const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const scopeEl = useCallback(() => {
    const node = boxRef.current;
    if (!node) return null;
    return (node.closest('form') ?? node.closest('[data-delete-scope]')) as HTMLElement | null;
  }, []);

  const buildBody = useCallback(() => {
    const el = scopeEl();
    const fd = el instanceof HTMLFormElement ? new FormData(el) : new FormData();
    if (el && !(el instanceof HTMLFormElement)) {
      el.querySelectorAll('input[name]').forEach((input) => {
        const field = input as HTMLInputElement;
        if (field.type === 'checkbox' && !field.checked) return;
        fd.append(field.name, field.value);
      });
    }
    if (payload) for (const [key, value] of Object.entries(payload)) fd.set(key, value);
    return fd;
  }, [payload, scopeEl]);

  const runAction = useCallback(async () => {
    try {
      if (action) await action(buildBody());
      if (onConfirm) await onConfirm();
      if (alive.current) setAnchor(null);
    } catch {
      // the row is still there (nothing was removed) — bring it back and say why
      if (alive.current) {
        setAnchor(null);
        restoreRow();
        setPhase('error');
        setError('مقدرناش نحذف، جرّب تاني.');
        window.setTimeout(() => alive.current && setError(null), 3600);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [action, buildBody, onConfirm]);

  function collapseRow(row: HTMLElement) {
    rowRef.current = row;
    savedStyle.current = { css: row.getAttribute('style') ?? '', hadStyle: row.hasAttribute('style') };
    const height = row.getBoundingClientRect().height;
    const ms = reduced() ? 0 : COLLAPSE_MS;
    row.style.overflow = 'hidden';
    row.style.transition = `height ${ms}ms ${EASE}, opacity ${ms}ms ${EASE}, margin ${ms}ms ${EASE}, padding ${ms}ms ${EASE}, border-width ${ms}ms ${EASE}`;
    row.style.height = `${height}px`;
    row.style.marginTop = '0px';
    row.style.marginBottom = '0px';
    requestAnimationFrame(() => {
      row.style.height = '0px';
      row.style.opacity = '0';
      row.style.paddingTop = '0px';
      row.style.paddingBottom = '0px';
    });
  }

  function restoreRow() {
    const row = rowRef.current;
    const saved = savedStyle.current;
    if (!row || !saved) return;
    row.style.transition = `height ${reduced() ? 0 : COLLAPSE_MS}ms ${EASE}, opacity ${reduced() ? 0 : COLLAPSE_MS}ms ${EASE}, margin ${reduced() ? 0 : COLLAPSE_MS}ms ${EASE}, padding ${reduced() ? 0 : COLLAPSE_MS}ms ${EASE}`;
    row.style.opacity = '1';
    row.style.height = '';
    row.style.marginTop = '';
    row.style.marginBottom = '';
    row.style.paddingTop = '';
    row.style.paddingBottom = '';
    window.setTimeout(() => {
      if (!saved.hadStyle) row.removeAttribute('style');
      else row.setAttribute('style', saved.css);
      row.style.overflow = '';
      row.style.transition = '';
    }, reduced() ? 0 : COLLAPSE_MS + 20);
    rowRef.current = null;
    savedStyle.current = null;
  }

  const start = useCallback(() => {
    if (phase !== 'idle') return;

    if (requireInput) {
      const el = scopeEl();
      const field = el?.querySelector(`input[name="${requireInput.name}"]`) as HTMLInputElement | null;
      const typed = (field?.value ?? '').trim();
      if (typed !== requireInput.expected.trim() && typed !== 'حذف') {
        setError(`اكتب «${requireInput.expected}» في الخانة الأول.`);
        window.setTimeout(() => alive.current && setError(null), 3600);
        return;
      }
    }

    setError(null);
    const node = boxRef.current;
    const row = node?.closest('li, tr, [data-delete-row]') as HTMLElement | null;

    if (row) {
      const rect = row.getBoundingClientRect();
      collapseRow(row);
      setAnchor({ top: Math.max(8, rect.top), left: rect.left, right: Math.max(8, window.innerWidth - rect.right) });
    }

    setPhase('gone');
    pending.current = () => {
      void runAction();
    };
    timer.current = window.setTimeout(() => {
      const flush = pending.current;
      pending.current = null;
      if (flush) flush();
    }, holdMs);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [holdMs, phase, requireInput, runAction, scopeEl]);

  const undo = useCallback(() => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
    pending.current = null;
    setAnchor(null);
    restoreRow();
    setPhase('idle');
  }, []);

  return (
    <span ref={boxRef} className={`relative inline-flex align-middle ${className ?? ''}`} data-delete-key={payload?.id ?? undefined}>
      <span
        onPointerDownCapture={(e) => {
          if (!requireInput) return;
          const el = scopeEl();
          const field = el?.querySelector(`input[name="${requireInput.name}"]`) as HTMLInputElement | null;
          const typed = (field?.value ?? '').trim();
          if (typed !== requireInput.expected.trim() && typed !== 'حذف') {
            e.stopPropagation();
            setError(`اكتب «${requireInput.expected}» في الخانة الأول.`);
            window.setTimeout(() => alive.current && setError(null), 3600);
          }
        }}
      >
        <HoldToConfirm
          duration={900}
          resetAfter={700}
          onConfirm={start}
          disabled={phase !== 'idle'}
          confirmedLabel={deletedLabel}
          icon={<TrashIcon className="h-3.5 w-3.5" />}
        >
          {label}
        </HoldToConfirm>
      </span>

      {error ? (
        <span role="status" className="absolute end-0 top-full z-30 mt-1 whitespace-nowrap text-[10.5px] text-red-300">
          {error}
        </span>
      ) : null}

      {mounted && anchor
        ? createPortal(
            <div
              data-undo-bar=""
              className="pointer-events-none fixed z-30 flex h-9 items-center justify-between gap-3 rounded-2xl bg-white/[0.045] px-3 backdrop-blur-md"
              style={{
                top: anchor.top,
                insetInlineStart: anchor.left,
                insetInlineEnd: anchor.right,
                animation: reduced() ? undefined : 'kewexUndoIn 200ms cubic-bezier(0.22,1,0.36,1)',
              }}
            >
              <span className="flex min-w-0 items-center gap-1.5 text-[10.5px] text-ivory/45">
                <TrashIcon className="h-3 w-3" />
                {deletedLabel}
              </span>
              <span className="flex items-center gap-2.5">
                <span aria-hidden className="relative h-[2px] w-12 overflow-hidden rounded-full bg-ivory/10">
                  <span
                    className="absolute inset-y-0 end-0 rounded-full bg-lime/70"
                    style={{ animation: reduced() ? undefined : `kewexUndoDrain ${holdMs}ms linear forwards` }}
                  />
                </span>
                <button
                  type="button"
                  onClick={undo}
                  className="pointer-events-auto shrink-0 rounded-full px-1.5 py-1 text-[10.5px] font-bold text-lime-ink transition-opacity hover:opacity-80"
                >
                  {undoLabel}
                </button>
              </span>
            </div>,
            document.body,
          )
        : null}
    </span>
  );
}

export default AnimatedDeleteButton;
