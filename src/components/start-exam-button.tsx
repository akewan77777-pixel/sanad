'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from './icons/Loader2';
import { play } from '../lib/sound/soundSettings';

export function StartExamButton({ examId, label = 'ابدأ الاختبار' }: { examId: string; label?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/exams/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ examId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error === 'attempts_exhausted' ? 'خلصت محاولاتك في الاختبار ده. كلّم د. أحمد لو محتاج محاولة زيادة.' : 'تعذّر بدء الاختبار الآن. حاول مرة أخرى.');
        setBusy(false);
        return;
      }
      router.push(data.redirect);
    } catch {
      setError('تعذّر الاتصال. حاول مرة أخرى.');
      setBusy(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClickCapture={() => play('examStart')}
        onClick={start}
        disabled={busy}
        className="btn-primary inline-flex h-11 items-center gap-2 rounded-full px-5 text-[13.5px] font-semibold transition-transform duration-300 hover:scale-[1.01] disabled:opacity-70"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        {busy ? 'جارٍ البدء...' : label}
      </button>
      {error ? <p className="mt-2 text-[12px] text-red-600 dark:text-red-300">{error}</p> : null}
    </div>
  );
}
