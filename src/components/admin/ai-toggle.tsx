'use client';

import { useState, useTransition } from 'react';
import { cn } from '../../lib/utils';
import { toggleAiAction } from '../../app/admin/settings/actions';

export function AiToggle({ initial }: { initial: boolean }) {
  const [enabled, setEnabled] = useState(initial);
  const [pending, start] = useTransition();
  const [error, setError] = useState('');

  function flip() {
    const next = !enabled;
    setEnabled(next);
    setError('');
    start(async () => {
      try {
        await toggleAiAction(next);
      } catch {
        setEnabled(!next);
        setError('لم يتم الحفظ، حاول مرة أخرى.');
      }
    });
  }

  return (
    <div>
      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        aria-label="الذكاء الاصطناعي"
        onClick={flip}
        disabled={pending}
        className={cn(
          'relative flex h-11 w-[74px] items-center rounded-full border px-1 transition-colors duration-300',
          enabled
            ? 'border-lime/40 bg-lime/20'
            : 'border-ivory/15 bg-ivory/[0.06]',
          pending && 'opacity-70',
        )}
      >
        <span
          className={cn(
            'grid h-8 w-8 place-items-center rounded-full text-[10px] font-bold transition-transform duration-300 ease-signature',
            enabled ? 'translate-x-0 bg-lime text-obsidian' : '-translate-x-[30px] bg-ivory/25 text-ivory/70',
          )}
        >
          {enabled ? 'ON' : 'OFF'}
        </span>
      </button>
      {error ? <p className="mt-2 text-[11px] text-red-300">{error}</p> : null}
    </div>
  );
}
