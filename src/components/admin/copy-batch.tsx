'use client';

import { BRAND, brandHost } from '@/lib/brand';

import { useState } from 'react';
import { Copy } from '../icons/Copy';
import { Check } from '../icons/Check';

type Row = { name: string; phone: string; password: string | null; status: 'created' | 'exists' | 'bad' };

/** The one-time passwords are shown once; copy them as a list for handing out. */
export function CopyBatch({ rows }: { rows: Row[] }) {
  const [done, setDone] = useState(false);
  const created = rows.filter((r) => r.status === 'created');

  const text = created.map((r) => `${r.name}\t${r.phone}\t${r.password}`).join('\n');
  // One message with every account in it: the owner forwards it in one tap to a
  // group, for students who have not opened the bot yet.
  const waText = created.length
    ? [`حسابات ${BRAND.name} الجديدة:`, ...created.map((r) => `• ${r.name} — ${r.phone} — كلمة السر: ${r.password}`), '', 'ادخل من ${brandHost} والتطبيق هيطلب منك تغيّر كلمة السر.'].join('\n')
    : '';
  const waHref = created.length ? `https://wa.me/?text=${encodeURIComponent(waText)}` : '';

  return (
    <div className="inline-flex flex-wrap items-center gap-2">
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 2200);
        } catch {}
      }}
      className="inline-flex h-9 items-center gap-1.5 rounded-full border border-tint/20 px-3.5 text-[11.5px] text-ivory/75 transition-colors hover:border-lavender/40 hover:text-ivory"
    >
      {done ? <Check className="h-3.5 w-3.5" strokeWidth={2.4} /> : <Copy className="h-3.5 w-3.5" strokeWidth={1.8} />}
      {done ? 'اتنسخ' : `نسخ ${created.length} حساب`}
    </button>
    {created.length ? (
      <a
        href={waHref}
        target="_blank"
        rel="noreferrer"
        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-emerald/30 bg-emerald/10 px-3.5 text-[11.5px] text-emerald-soft transition-colors hover:border-emerald/60"
      >
        ابعتهم واتساب ({created.length})
      </a>
    ) : null}
    </div>
  );
}
