'use client';

import { useState } from 'react';
import { Plus } from '../icons/Plus';
import { X } from '../icons/X';

/**
 * النماذج الطويلة (مادة جديدة، اختبار جديد، استيراد) تبقى مطوية ورا زرار،
 * فالصفحة تفتح على القائمة نفسها.
 */
export function Collapsible({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="glass rounded-[26px] p-4 sm:p-5">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 text-right"
      >
        <span className="min-w-0">
          <span className="block text-[13.5px] font-bold text-ivory">{title}</span>
          {hint ? <span className="mt-0.5 block text-[11px] leading-5 text-ivory/45">{hint}</span> : null}
        </span>
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-tint/15 text-ivory/60">
          {open ? <X className="h-3.5 w-3.5" strokeWidth={2} /> : <Plus className="h-3.5 w-3.5" strokeWidth={2} />}
        </span>
      </button>
      {open ? <div className="mt-4">{children}</div> : null}
    </div>
  );
}
