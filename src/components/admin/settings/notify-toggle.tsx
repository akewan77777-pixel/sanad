'use client';

import { useState, useTransition } from 'react';
import { cn } from '../../../lib/utils';
import { setNotificationAction } from '../../../app/admin/settings/actions';

/** One switch per notification kind, saved the moment it is flipped. */
export function NotifyToggle({
  kind,
  initial,
  label,
  hint,
}: {
  kind: 'signup' | 'exam_finished' | 'question_report' | 'publish';
  initial: boolean;
  label: string;
  hint: string;
}) {
  const [on, setOn] = useState(initial);
  const [pending, start] = useTransition();
  const [error, setError] = useState('');

  function flip() {
    const next = !on;
    setOn(next);
    setError('');
    start(async () => {
      try {
        await setNotificationAction(kind, next);
      } catch {
        setOn(!next);
        setError('متحفظش، جرّب تاني.');
      }
    });
  }

  return (
    <div className="flex items-start justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="text-[12.5px] font-semibold text-ivory">{label}</p>
        <p className="mt-1 text-[11px] leading-5 text-ivory/45">{hint}</p>
        {error ? <p className="mt-1 text-[11px] text-red-300">{error}</p> : null}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        onClick={flip}
        disabled={pending}
        className={cn(
          'relative flex h-9 w-[62px] shrink-0 items-center rounded-full border px-1 transition-colors duration-300',
          on ? 'border-lime/40 bg-lime/20' : 'border-ivory/15 bg-ivory/[0.06]',
          pending && 'opacity-70',
        )}
      >
        <span
          className={cn(
            'grid h-7 w-7 place-items-center rounded-full text-[9px] font-bold transition-transform duration-300 ease-signature',
            on ? 'translate-x-0 bg-lime text-obsidian' : '-translate-x-[26px] bg-ivory/25 text-ivory/70',
          )}
        >
          {on ? 'ON' : 'OFF'}
        </span>
      </button>
    </div>
  );
}
