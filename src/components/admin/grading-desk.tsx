'use client';

import { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { saveGrade } from '../../app/admin/grading/actions';

export type PendingItem = {
  answerId: string;
  attemptId: string;
  examId: string;
  prompt: string;
  kind: string;
  maxPoints: number;
  answer: string;
  modelAnswer: string;
  student: string;
  subject: string;
  examTitle: string;
  submitted: string;
};

type Suggestion = { score: number; reason: string; comment: string; confidence: 'high' | 'medium' | 'low' };

/**
 * شاشة التصحيح: سؤال واحد في المرة، الطالب وجوابه في نص الشاشة، اقتراح
 * الذكاء الاصطناعي على الجنب، والاعتماد أو التعديل بضغطة.
 */
export function GradingDesk({ items }: { items: PendingItem[] }) {
  const [index, setIndex] = useState(0);
  const [points, setPoints] = useState<number | null>(null);
  const [note, setNote] = useState('');
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [saved, setSaved] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const item = items[index];
  const total = items.length;
  const done = useMemo(() => index >= total, [index, total]);

  if (!total) {
    return (
      <div className="glass mt-5 rounded-[24px] px-6 py-10 text-center">
        <p className="text-[14px] font-bold text-ivory">مفيش إجابات مستنية التصحيح</p>
        <p className="mt-2 text-[12px] text-ivory/50">كل المقالي اتصحح. الاختياري وصح/غلط بيتصححوا لوحدهم.</p>
      </div>
    );
  }

  if (done) {
    return (
      <div className="glass mt-5 rounded-[24px] px-6 py-10 text-center">
        <p className="text-[15px] font-bold text-ivory">خلصت الطابور — صححت {saved} إجابة</p>
        <p className="mt-2 text-[12px] text-ivory/50">النتايج اتحدّثت والطلاب هيشوفوها على طول.</p>
        <Link href="/admin/attempts" className="mt-5 inline-flex h-10 items-center rounded-full bg-tint/10 px-5 text-[12px] text-ivory">
          راجع المحاولات
        </Link>
      </div>
    );
  }

  const step = (delta: number) => {
    setIndex((i) => Math.max(0, Math.min(total, i + delta)));
    setPoints(null);
    setNote('');
    setSuggestion(null);
    setAiError(null);
    setError(null);
  };

  const askAi = async () => {
    setAiBusy(true);
    setAiError(null);
    try {
      const res = await fetch('/api/admin/grade', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ answerId: item.answerId }),
      });
      const json = (await res.json()) as Suggestion & { error?: string };
      if (!res.ok) {
        setAiError(json.error ?? 'الاقتراح فشل.');
        return;
      }
      setSuggestion(json);
      setPoints(json.score);
      if (!note) setNote(json.comment);
    } catch {
      setAiError('الاقتراح فشل — جرّب تاني.');
    } finally {
      setAiBusy(false);
    }
  };

  const save = () => {
    if (points === null) {
      setError('اكتب الدرجة الأول.');
      return;
    }
    start(async () => {
      const res = await saveGrade({ answerId: item.answerId, points, note, aiScore: suggestion?.score ?? null });
      if (!res.ok) {
        setError(res.error ?? 'الحفظ فشل.');
        return;
      }
      setSaved((n) => n + 1);
      step(1);
    });
  };

  const chips = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(item.maxPoints * f * 2) / 2);
  const pct = Math.round((index / total) * 100);

  return (
    <div className="mt-5">
      <div className="flex items-center justify-between gap-3">
        <p className="num text-[12px] text-ivory/60">
          {index + 1} من {total}
        </p>
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-tint/10">
          <div className="h-full rounded-full bg-[linear-gradient(90deg,#244BFF,#7656DB)] transition-all" style={{ width: `${pct}%` }} />
        </div>
        <p className="text-[11px] text-ivory/40">اتصحح {saved}</p>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        {/* السؤال وجواب الطالب */}
        <section className="glass rounded-[24px] px-5 py-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] text-ivory/45">{item.subject} · {item.examTitle}</p>
              <p className="mt-1 text-[13px] font-bold text-ivory">{item.student}</p>
            </div>
            <span className="num rounded-full bg-tint/10 px-3 py-1 text-[11px] text-ivory/70">من {item.maxPoints} درجة</span>
          </div>

          <p className="mt-4 text-[13px] leading-8 text-ivory">{item.prompt}</p>

          <p className="mt-4 text-[10.5px] tracking-[0.14em] text-ivory/40">إجابة الطالب</p>
          <div className="mt-2 max-h-[38vh] overflow-y-auto rounded-[18px] bg-tint/[0.05] px-4 py-3">
            <p className="whitespace-pre-wrap text-[12.5px] leading-8 text-ivory/85">
              {item.answer.trim() || 'الطالب ماسابش إجابة.'}
            </p>
          </div>

          {item.modelAnswer ? (
            <details className="mt-3 rounded-[16px] bg-tint/[0.04] px-4 py-2">
              <summary className="cursor-pointer text-[11px] text-ivory/55">الإجابة النموذجية</summary>
              <p className="mt-2 whitespace-pre-wrap text-[12px] leading-7 text-ivory/70">{item.modelAnswer}</p>
            </details>
          ) : null}
        </section>

        {/* التصحيح */}
        <section className="glass rounded-[24px] px-5 py-5">
          <button
            type="button"
            onClick={askAi}
            disabled={aiBusy}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[linear-gradient(135deg,#244BFF,#7656DB)] px-4 py-3 text-[12.5px] font-black text-white shadow-[0_14px_30px_-16px_rgba(36,75,255,0.9)] transition-transform active:scale-[0.98] disabled:opacity-60"
          >
            {aiBusy ? 'بيصحح…' : 'اقترح درجة بالذكاء الاصطناعي'}
          </button>
          {aiError ? <p className="mt-2 text-[11px] text-red-300">{aiError}</p> : null}

          {suggestion ? (
            <div className="mt-3 rounded-[18px] bg-tint/[0.06] px-4 py-3">
              <div className="flex items-baseline justify-between">
                <p className="num text-[22px] font-black text-ivory">
                  {suggestion.score}
                  <span className="text-[12px] text-ivory/50"> / {item.maxPoints}</span>
                </p>
                <span className="rounded-full bg-tint/10 px-2 py-0.5 text-[10px] text-ivory/55">
                  {suggestion.confidence === 'high' ? 'ثقة عالية' : suggestion.confidence === 'low' ? 'ثقة ضعيفة' : 'ثقة متوسطة'}
                </span>
              </div>
              <p className="mt-2 text-[11.5px] leading-6 text-ivory/70">{suggestion.reason}</p>
              <p className="mt-2 text-[11.5px] leading-6 text-ivory/55">تعليق للطالب: {suggestion.comment}</p>
              <button
                type="button"
                onClick={() => { setPoints(suggestion.score); setNote(suggestion.comment); }}
                className="mt-3 w-full rounded-xl bg-tint/10 px-3 py-2 text-[11.5px] font-bold text-ivory"
              >
                اعتمد الاقتراح
              </button>
            </div>
          ) : null}

          <p className="mt-4 text-[10.5px] tracking-[0.14em] text-ivory/40">الدرجة</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {chips.map((c, i) => (
              <button
                key={c}
                type="button"
                onClick={() => setPoints(c)}
                className={`num rounded-full px-3 py-1.5 text-[11.5px] font-bold transition-colors ${
                  points === c ? 'bg-[linear-gradient(135deg,#244BFF,#7656DB)] text-white' : 'bg-tint/[0.07] text-ivory/70'
                }`}
              >
                {c}
                <span className="ms-1 text-[9.5px] opacity-60">{['٠٪', '٢٥٪', '٥٠٪', '٧٥٪', '١٠٠٪'][i]}</span>
              </button>
            ))}
          </div>

          <input
            type="number"
            inputMode="decimal"
            step={0.5}
            min={0}
            max={item.maxPoints}
            value={points ?? ''}
            onChange={(e) => setPoints(e.target.value === '' ? null : Number(e.target.value))}
            placeholder={`0 – ${item.maxPoints}`}
            className="num mt-3 w-full rounded-2xl bg-tint/[0.06] px-4 py-2.5 text-[14px] font-bold text-ivory outline-none"
          />

          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            placeholder="تعليق للطالب (اختياري)"
            className="mt-3 w-full rounded-2xl bg-tint/[0.06] px-4 py-3 text-[12px] leading-7 text-ivory outline-none"
          />

          {error ? <p className="mt-2 text-[11px] text-red-300">{error}</p> : null}

          <button
            type="button"
            onClick={save}
            disabled={pending}
            className="mt-3 w-full rounded-2xl bg-[linear-gradient(135deg,#1FA97A,#0F7A55)] px-4 py-3 text-[13px] font-black text-white shadow-[0_14px_30px_-16px_rgba(31,169,122,0.9)] transition-transform active:scale-[0.98] disabled:opacity-60"
          >
            {pending ? 'بيحفظ…' : 'احفظ وانتقل للتالي'}
          </button>

          <div className="mt-2 flex gap-2">
            <button type="button" onClick={() => step(-1)} disabled={index === 0} className="flex-1 rounded-xl bg-tint/[0.06] px-3 py-2 text-[11.5px] text-ivory/60 disabled:opacity-40">
              السابق
            </button>
            <button type="button" onClick={() => step(1)} className="flex-1 rounded-xl bg-tint/[0.06] px-3 py-2 text-[11.5px] text-ivory/60">
              تخطّي
            </button>
          </div>

          <Link href={`/admin/attempts/${item.attemptId}`} className="mt-3 block text-center text-[11px] text-ivory/40">
            افتح المحاولة كاملة
          </Link>
        </section>
      </div>
    </div>
  );
}
