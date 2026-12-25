'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ShareResult } from './share-result';

export type QuickQuestion = {
  id: string;
  kind: 'mcq' | 'true_false';
  prompt: string;
  points: number;
  options: { id: string; label: string; correct: boolean }[];
};

const SECONDS = 60;

/**
 * The 60-second quiz: a fast self-test, nothing is saved to the account.
 * A wrong answer never stops the clock — it just moves on.
 */
export function QuickQuiz({ subject, questions }: { subject: string; questions: QuickQuestion[] }) {
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [left, setLeft] = useState(SECONDS);
  const [done, setDone] = useState(false);
  const startedAt = useRef<number>(0);

  const finish = useCallback(() => setDone(true), []);

  useEffect(() => {
    if (!started || done) return;
    const id = window.setInterval(() => {
      setLeft((v) => {
        if (v <= 1) {
          window.clearInterval(id);
          finish();
          return 0;
        }
        return v - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [started, done, finish]);

  const score = useMemo(() => {
    let right = 0;
    let max = 0;
    for (const q of questions) {
      max += q.points;
      const picked = answers[q.id];
      if (!picked) continue;
      const opt = q.options.find((o) => o.id === picked);
      if (opt?.correct) right += q.points;
    }
    return { right, max };
  }, [answers, questions]);

  const answered = Object.keys(answers).length;

  function pick(optionId: string) {
    const q = questions[index];
    if (!q || answers[q.id]) return;
    setAnswers((a) => ({ ...a, [q.id]: optionId }));
    window.setTimeout(() => {
      if (index + 1 >= questions.length) finish();
      else setIndex((i) => i + 1);
    }, 260);
  }

  if (!questions.length) {
    return <p className="glass rounded-[24px] px-5 py-4 text-[12.5px] text-ivory">مفيش أسئلة كفاية في المادة دي لعمل كويز.</p>;
  }

  if (!started) {
    return (
      <button
        type="button"
        onClick={() => {
          setStarted(true);
          startedAt.current = Date.now();
        }}
        className="inline-flex h-12 items-center gap-2 rounded-full bg-gradient-to-l from-[#8b7cf6] to-[#5b4bd6] px-6 text-[13px] font-black text-white"
      >
        كويز ٦٠ ثانية
      </button>
    );
  }

  if (done) {
    const pct = score.max ? Math.round((score.right / score.max) * 100) : 0;
    return (
      <div className="glass rounded-[26px] p-5">
        <p className="text-[12px] text-muted">خلصت الكويز</p>
        <p className="num mt-2 font-display text-[40px] font-black leading-none text-ivory">{pct}%</p>
        <p className="num mt-1 text-[12px] text-soft">
          {score.right} من {score.max} درجة · {answered} من {questions.length} سؤال
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <ShareResult pct={pct} score={score.right} max={score.max} subject={subject} title="كويز ٦٠ ثانية" passed={pct >= 50} who="" />
          <button
            type="button"
            onClick={() => {
              setStarted(false);
              setDone(false);
              setIndex(0);
              setAnswers({});
              setLeft(SECONDS);
            }}
            className="inline-flex h-11 items-center rounded-full bg-tint/[0.08] px-5 text-[12.5px] font-bold text-ivory"
          >
            جرّب تاني
          </button>
        </div>
      </div>
    );
  }

  const q = questions[index];
  return (
    <div className="glass rounded-[26px] p-5">
      <div className="flex items-center justify-between">
        <span className="num text-[11.5px] text-muted">
          سؤال {index + 1} من {questions.length}
        </span>
        <span className={`num text-[15px] font-black ${left <= 10 ? 'text-red-400' : 'text-ivory'}`}>{left}ث</span>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full bg-gradient-to-l from-[#8b7cf6] to-[#7ff3e0]" style={{ width: `${(left / SECONDS) * 100}%` }} />
      </div>
      <p className="mt-4 text-[14px] leading-8 text-ivory">{q.prompt}</p>
      <div className="mt-4 grid gap-2">
        {q.options.map((o) => {
          const picked = answers[q.id] === o.id;
          return (
            <button
              key={o.id}
              type="button"
              onClick={() => pick(o.id)}
              className={`rounded-2xl px-4 py-3 text-right text-[13px] transition-colors ${
                picked ? (o.correct ? 'bg-emerald-500/20 text-emerald-200' : 'bg-red-500/20 text-red-200') : 'bg-tint/[0.06] text-ivory hover:bg-tint/[0.12]'
              }`}
            >
              {o.label === 'true' ? 'صح' : o.label === 'false' ? 'خطأ' : o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
