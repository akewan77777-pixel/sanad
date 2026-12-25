'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Sparkles } from './icons/Sparkles';
import { ArrowUp } from './icons/ArrowUp';
import { CheckCircle2 } from './icons/CheckCircle2';
import { cn } from '../lib/utils';

type Stage = { pct: number; label: string };
type Result = { materialId: string; examId: string | null; summaryChars: number; questions: number; notes: string[] };

export function LectureUpload({ subjectId }: { subjectId: string }) {
  const input = useRef<HTMLInputElement | null>(null);
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState<Stage | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState('');

  async function upload(file: File) {
    setBusy(true);
    setError('');
    setResult(null);
    setStage({ pct: 4, label: 'جارٍ رفع الملف' });
    try {
      const body = new FormData();
      body.append('file', file);
      body.append('subjectId', subjectId);
      const res = await fetch('/api/ai/lecture', { method: 'POST', body });
      if (!res.ok || !res.body) {
        const payload = await res.json().catch(() => null);
        setError(payload?.error ?? 'تعذّر رفع المحاضرة. حاول مرة أخرى.');
        setStage(null);
        setBusy(false);
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';
        for (const raw of lines) {
          if (!raw.trim()) continue;
          let event: Record<string, unknown>;
          try {
            event = JSON.parse(raw);
          } catch {
            continue;
          }
          if (event.type === 'stage') {
            setStage({ pct: Number(event.pct) || 0, label: String(event.label ?? '') });
          } else if (event.type === 'done') {
            setResult(event as unknown as Result);
            setStage({ pct: 100, label: 'تم' });
            router.refresh();
          } else if (event.type === 'error') {
            setError(String(event.message ?? 'تعذّر إكمال التوليد.'));
          }
        }
      }
    } catch {
      setError('انقطع الاتصال أثناء المعالجة. الملف قد يكون محفوظًا، راجع قائمة الملخصات.');
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  }

  return (
    <div className="rounded-[22px] border border-ivory/10 bg-ivory/[0.03] p-3">
      <input
        ref={input}
        type="file"
        accept="application/pdf,image/*"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void upload(file);
        }}
      />
      <button
        type="button"
        disabled={busy}
        onClick={() => input.current?.click()}
        className={cn(
          'flex h-10 w-full items-center justify-center gap-2 rounded-2xl border border-lime/30 bg-lime/10 text-[12.5px] font-bold text-ivory transition-colors hover:bg-lime/20',
          busy && 'opacity-60',
        )}
      >
        <ArrowUp className="h-4 w-4" strokeWidth={2} />
        {busy ? 'جارٍ المعالجة…' : 'ارفع محاضرة'}
      </button>

      {stage ? (
        <div className="mt-3">
          <div className="flex items-center justify-between text-[11px] text-ivory/55">
            <span className="truncate">{stage.label}</span>
            <span className="num">{stage.pct}%</span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-ivory/10">
            <div
              className="h-full rounded-full bg-gradient-to-l from-lime to-plum transition-[width] duration-500 ease-signature"
              style={{ width: `${Math.min(100, Math.max(3, stage.pct))}%` }}
            />
          </div>
        </div>
      ) : null}

      {result ? (
        <p className="mt-3 flex items-start gap-2 text-[11.5px] leading-6 text-ivory/70">
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-lime" strokeWidth={2} />
          <span>
            تم. الملخص محفوظ في ملخصات المادة ({result.summaryChars} حرف)، و{result.questions} سؤالًا محفوظة كاختبار غير منشور للمراجعة.
            {result.notes.length ? ` ${result.notes.join(' ')}` : ''}
          </span>
        </p>
      ) : null}

      {error ? <p className="mt-3 text-[11.5px] leading-6 text-red-300">{error}</p> : null}

      {!busy && !result && !error ? (
        <p className="mt-2 flex items-center gap-1.5 text-[10.5px] text-ivory/35">
          <Sparkles className="h-3 w-3" /> PDF أو صورة، والنتيجة تُراجع قبل النشر.
        </p>
      ) : null}
    </div>
  );
}
