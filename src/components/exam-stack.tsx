'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { m, useReducedMotion } from './motion-lite';
import { ArrowLeft } from './icons/ArrowLeft';
import type { SubjectExam } from './exams-by-subject';

const KIND_LABEL: Record<string, string> = {
  mcq: 'اختيار من متعدد',
  true_false: 'صح / خطأ',
  essay: 'مقالي',
  mixed: 'مختلط',
};

const TINTS = ['99,140,255', '140,110,255', '80,150,255', '160,110,235', '110,130,255'];

const EASE = [0.22, 1, 0.36, 1] as const;
const DURATION = 0.78; // his number: 650–900ms

type Place = 'center' | 'right' | 'left' | 'hidden';

/**
 * Exam cards as a three-card stack, after the reference clip: the focused
 * card sits in the middle, the previous one waits on the left, the next on
 * the right, both smaller and behind it. Changing cards glides the next one
 * into the middle while the focused one shrinks away to the left, so there is
 * never a gap and never a jump. Transform, opacity and a light blur only.
 */
export function ExamStack({ exams, subject }: { exams: SubjectExam[]; subject?: string }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [width, setWidth] = useState(0);
  const railRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const count = exams.length;

  const go = useCallback(
    (next: number) => {
      if (count === 0) return;
      setIndex(((next % count) + count) % count);
    },
    [count],
  );

  useEffect(() => {
    const el = railRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (count < 2 || paused || reduce) return;
    const t = window.setTimeout(() => go(index + 1), 5600);
    return () => window.clearTimeout(t);
  }, [index, count, paused, reduce, go]);

  if (count === 0) return null;

  const cardW = width ? Math.min(width * 0.82, 340) : 300;
  const sideShift = cardW * 0.62;

  return (
    <div
      className={`kx-stack${count === 1 ? ' kx-stack--single' : ''}`}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); setPaused(true); go(index + 1); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); setPaused(true); go(index - 1); }
      }}
    >
      <div ref={railRef} className="kx-stack-rail" aria-live="polite">
        {exams.map((exam, i) => {
          const offset = ((i - index) % count + count) % count;
          const place: Place = offset === 0 ? 'center' : offset === 1 ? 'right' : offset === count - 1 ? 'left' : 'hidden';
          const target =
            place === 'center'
              ? { x: 0, scale: 1, rotateY: 0, opacity: 1 }
              : place === 'right'
                ? { x: sideShift, scale: 0.66, rotateY: -14, opacity: 0.9 }
                : place === 'left'
                  ? { x: -sideShift, scale: 0.66, rotateY: 14, opacity: 0.9 }
                  : { x: 0, scale: 0.5, rotateY: 0, opacity: 0 };
          const best = exam.best === null ? null : Number(exam.best);
          const running = Number(exam.in_progress) > 0;
          return (
            <m.div
              key={exam.id}
              className="kx-stack-slot"
              data-place={place}
              initial={false}
              animate={reduce ? { opacity: target.opacity } : target}
              transition={{ duration: reduce ? 0.2 : DURATION, ease: EASE }}
              style={{ width: cardW, zIndex: place === 'center' ? 3 : place === 'hidden' ? 1 : 2 }}
              aria-hidden={place !== 'center'}
              drag={place === 'center' && count > 1 ? 'x' : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.12}
              onDragEnd={(_: any, info: any) => {
                setPaused(true);
                if (info.offset.x < -50) go(index + 1);
                else if (info.offset.x > 50) go(index - 1);
              }}
            >
              <Link
                href={`/exams/${exam.id}`}
                tabIndex={place === 'center' ? 0 : -1}
                onClick={(e) => {
                  if (place !== 'center') {
                    e.preventDefault();
                    setPaused(true);
                    go(i);
                  }
                }}
                className="exam-card liquid-glass kx-stack-card group relative flex h-full flex-col overflow-hidden rounded-[28px] p-5 transition-transform duration-200 active:scale-[0.985]"
                style={{ '--tint-rgb': TINTS[i % TINTS.length] } as React.CSSProperties}
              >
                <span aria-hidden className="kx-stack-plus">+</span>
                <div className="flex items-center justify-between gap-2">
                  <span className="exam-kind truncate rounded-full px-2.5 py-1 text-[10.5px] font-medium">
                    {KIND_LABEL[exam.kind] ?? exam.kind}
                  </span>
                  {running ? (
                    <span className="shrink-0 rounded-full bg-[#2C48E9] px-2.5 py-1 text-[10px] font-bold text-white">قيد الحل</span>
                  ) : null}
                </div>
                {place === 'center' && subject ? (
                  <p className="exam-meta mt-2 truncate text-[11px] opacity-60">{subject}</p>
                ) : null}
                <h3 className="exam-title mt-3 font-display text-[19px] font-bold leading-[1.45] tracking-[-0.01em] [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:3] overflow-hidden">
                  {exam.title}
                </h3>
                {place === 'center' ? (
                  <>
                    <div className="exam-meta num mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px]">
                      <span>{exam.questions} سؤال</span>
                      <span className="opacity-40">·</span>
                      <span>{exam.duration_minutes ? `${exam.duration_minutes} دقيقة` : 'بدون مؤقت'}</span>
                      {best !== null ? (
                        <>
                          <span className="opacity-40">·</span>
                          <span>أفضل نتيجة {best}%</span>
                        </>
                      ) : null}
                    </div>
                    <div className="mt-auto flex items-center justify-between gap-3 pt-4">
                      <span className="exam-cta flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[12px] font-bold">
                        {running ? 'أكمل الاختبار' : 'ابدأ الاختبار'}
                        <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2.2} />
                      </span>
                      <span className="exam-meta num text-[10.5px] opacity-70" dir="rtl">
                        {Number(exam.attempts) > 0 ? `${exam.attempts} محاولة` : 'لم تُحل بعد'}
                      </span>
                    </div>
                  </>
                ) : (
                  <p className="exam-meta num mt-2 text-[11px] opacity-70">{exam.questions} سؤال</p>
                )}
              </Link>
            </m.div>
          );
        })}
      </div>

      {count > 1 ? (
        <div className="kx-stack-dots">
          {count <= 7 ? (
            exams.map((exam, i) => (
              <button
                key={exam.id}
                type="button"
                aria-label={`اختبار ${i + 1}`}
                aria-current={i === index}
                onClick={() => { setPaused(true); go(i); }}
                className={`kx-stack-dot ${i === index ? 'is-on' : ''}`}
              />
            ))
          ) : (
            <span className="kx-stack-count num" dir="ltr">
              {String(index + 1).padStart(2, '0')}/{String(count).padStart(2, '0')}
            </span>
          )}
        </div>
      ) : null}
    </div>
  );
}
