'use client';

import { useState } from 'react';

const REASONS = [
  { key: 'no_correct', label: 'الإجابة الصحيحة مش موجودة' },
  { key: 'wrong_key', label: 'المفتاح غلط' },
  { key: 'incomplete', label: 'السؤال ناقص' },
  { key: 'unclear', label: 'مش واضح' },
] as const;

/**
 * A quiet way for a student to say a question is wrong, right where he sees it:
 * one tap on the reason, an optional line, done. Nothing about the question
 * changes here; the admin sees it under the answer keys.
 */
export function ReportQuestion({ questionId, tone = 'default' }: { questionId: string; tone?: 'default' | 'quiet' }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');

  if (state === 'done') {
    return <span className="text-[10.5px] text-lime-ink">وصلنا، هنراجع السؤال.</span>;
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`rounded-full border px-2.5 py-1 text-[10.5px] transition-colors ${
          tone === 'quiet'
            ? 'border-transparent text-ivory/35 hover:text-ivory/70'
            : 'border-tint/15 text-ivory/55 hover:border-lime hover:text-ivory'
        }`}
      >
        فيها حاجة غلط؟
      </button>
    );
  }

  async function send() {
    if (!reason) return;
    setState('sending');
    try {
      const res = await fetch('/api/exams/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questionId, reason, note }),
      });
      setState(res.ok ? 'done' : 'error');
    } catch {
      setState('error');
    }
  }

  return (
    <div className="mt-2 w-full rounded-2xl border border-tint/12 bg-tint/[0.04] p-2.5">
      <p className="mb-2 text-[11px] text-ivory/60">إيه المشكلة في السؤال؟</p>
      <div className="flex flex-wrap gap-1.5">
        {REASONS.map((r) => (
          <button
            key={r.key}
            type="button"
            aria-pressed={reason === r.key}
            onClick={() => setReason(r.key)}
            className={`rounded-full px-2.5 py-1.5 text-[10.5px] transition-colors ${
              reason === r.key ? 'bg-lime text-obsidian' : 'bg-tint/[0.07] text-ivory/65 hover:bg-tint/[0.12]'
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>
      <input
        value={note}
        onChange={(e) => setNote(e.target.value)}
        maxLength={300}
        placeholder="سطر زيادة لو حابب (اختياري)"
        className="mt-2 h-9 w-full rounded-full bg-tint/[0.06] px-3 text-[11px] text-ivory placeholder:text-ivory/30 focus:bg-tint/[0.09] focus:outline-none"
      />
      <div className="mt-2 flex items-center gap-2">
        <button
          type="button"
          disabled={!reason || state === 'sending'}
          onClick={send}
          className="rounded-full bg-lime px-3 py-1.5 text-[11px] font-semibold text-obsidian disabled:opacity-40"
        >
          {state === 'sending' ? 'بيتبعت...' : 'ابعت البلاغ'}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="text-[10.5px] text-ivory/40">
          إلغاء
        </button>
        {state === 'error' ? <span className="text-[10.5px] text-rose-ink">مقدرناش نبعته، جرّب تاني.</span> : null}
      </div>
    </div>
  );
}
