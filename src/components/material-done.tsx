'use client';

import { useState } from 'react';
import { Check } from './icons/Check';

/** «خلصت الملف» feeds the per-subject counter. */
export function MaterialDone({ materialId, initial }: { materialId: string; initial: boolean }) {
  const [done, setDone] = useState(initial);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    const next = !done;
    setBusy(true);
    setDone(next);
    try {
      const res = await fetch(`/api/materials/${materialId}/done`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ done: next }),
      });
      if (!res.ok) setDone(!next);
    } catch {
      setDone(!next);
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void toggle()}
      disabled={busy}
      aria-pressed={done}
      className={`inline-flex h-10 items-center gap-2 rounded-2xl border px-3.5 text-[12.5px] transition-colors ${
        done ? 'border-emerald/45 bg-emerald/12 text-emerald' : 'border-tint/15 text-ivory/70 hover:border-emerald dark:border-ivory/20 dark:text-ivory/70'
      }`}
    >
      <Check className="h-4 w-4" strokeWidth={2} />
      {done ? 'خلصته' : 'خلصت الملف'}
    </button>
  );
}
