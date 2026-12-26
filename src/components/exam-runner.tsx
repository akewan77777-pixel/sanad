'use client';

import { ar } from '@/lib/arabic-numerals';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check } from './icons/Check';
import { ReportQuestion } from './report-question';
import { ChevronLeft } from './icons/ChevronLeft';
import { ChevronRight } from './icons/ChevronRight';
import { Clock } from './icons/Clock';
import { cn } from '../lib/utils';
import type { MascotMood } from './mascot';
import { play } from '../lib/sound/soundSettings';

type Option = { id: string; label: string };

/** Arabic marks keep the options in order: أ، ب، ج، د... */
const OPTION_MARKS = ['أ', 'ب', 'ج', 'د', 'هـ', 'و', 'ز', 'ح'];
type Kind = 'mcq' | 'true_false' | 'essay' | 'qa';
type Question = { id: string; kind: Kind; prompt: string; points: number; options: Option[] };
type Answer = { questionId: string; optionId: string | null; boolAnswer: boolean | null; essayText: string };
type IndexItem = { kind: Kind };

const FLUSH_AFTER_MS = 500;

/**
 * The exam runner never holds the whole exam: it knows the shape of every
 * question (id + kind) and pulls the text of the page the student is on.
 * Answers are collected here and sent in batches, so one tap is not one
 * round trip.
 */
export function ExamRunner({
  attemptId,
  examId,
  examTitle,
  kinds,
  answeredPositions,
  firstPage,
  deadline,
  pageSize = 25,
}: {
  attemptId: string;
  examId: string;
  examTitle: string;
  /** one letter per question, in order: m = اختياري, t = صح وغلط, e = مقالي */
  kinds: string;
  answeredPositions: number[];
  firstPage: Question[];
  deadline: string | null;
  pageSize?: number;
}) {
  const router = useRouter();
  const index = useMemo<IndexItem[]>(
    () => [...kinds].map((c) => ({ kind: (c === 't' ? 'true_false' : c === 'e' ? 'essay' : c === 'q' ? 'qa' : 'mcq') as Kind })),
    [kinds],
  );
  const total = index.length;
  const submittingRef = useRef(false);
  const [pages, setPages] = useState<Record<number, Question[]>>(() => ({ 0: firstPage }));
  const loadingPages = useRef<Set<number>>(new Set());
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [answered, setAnswered] = useState<Set<number>>(() => new Set(answeredPositions));
  const [current, setCurrent] = useState(0);
  const restored = useRef(false);
  const [confirming, setConfirming] = useState(false);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [mood, setMood] = useState<MascotMood>('idle');
  const [notice, setNotice] = useState<string | null>(null);
  const moodTimer = useRef<number | null>(null);

  const queue = useRef<Map<string, Answer>>(new Map());
  const flushTimer = useRef<number | null>(null);
  const savingTimer = useRef<number | null>(null);

  function react(next: MascotMood) {
    setMood(next);
    if (moodTimer.current) window.clearTimeout(moodTimer.current);
    moodTimer.current = window.setTimeout(() => setMood('idle'), 1600);
  }

  useEffect(
    () => () => {
      if (moodTimer.current) window.clearTimeout(moodTimer.current);
      if (flushTimer.current) window.clearTimeout(flushTimer.current);
      if (savingTimer.current) window.clearTimeout(savingTimer.current);
    },
    [],
  );

  const pageOf = useCallback((i: number) => Math.floor(i / pageSize), [pageSize]);
  const currentPage = pageOf(current);

  const loadPage = useCallback(
    async (page: number) => {
      if (loadingPages.current.has(page)) return;
      loadingPages.current.add(page);
      try {
        const res = await fetch(`/api/exams/questions?attemptId=${attemptId}&page=${page}&size=${pageSize}`);
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as { questions: Question[] };
        setPages((prev) => ({ ...prev, [page]: data.questions }));
      } catch {
        setNotice('مش قادرين نجيب الأسئلة دلوقتي. جرّب تصفح تاني أو اعمل تحديث للصفحة.');
      } finally {
        loadingPages.current.delete(page);
      }
    },
    [attemptId, pageSize],
  );

  // coming back to the exam (a refresh, a call, a dead battery) should land where they stopped.
  // this runs after the first render, never during it, so the server and the client agree.
  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    try {
      const saved = Number(window.sessionStorage.getItem(`kewex-exam-pos-${attemptId}`));
      if (Number.isFinite(saved) && saved > 0) setCurrent(Math.min(total - 1, saved));
    } catch {}
  }, [attemptId, total]);

  useEffect(() => {
    if (!pages[currentPage]) void loadPage(currentPage);
  }, [currentPage, pages, loadPage]);

  const flush = useCallback(async () => {
    if (!queue.current.size) return;
    const items = [...queue.current.values()];
    queue.current.clear();
    setSaving(true);
    try {
      const res = await fetch('/api/exams/answers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ attemptId, items }),
      });
      if (res.status === 409) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        if (data.error === 'time_up') {
          setNotice('الوقت خلص. الإجابات اللي اتحفظت قبل كده هتتصحح، وأي إجابة بعد الوقت مش هتتحسب.');
        }
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
    } catch {
      // keep them and try once more shortly; the student keeps working either way
      for (const item of items) if (!queue.current.has(item.questionId)) queue.current.set(item.questionId, item);
      window.setTimeout(() => void flush(), 2000);
    } finally {
      if (savingTimer.current) window.clearTimeout(savingTimer.current);
      savingTimer.current = window.setTimeout(() => setSaving(false), 600);
    }
  }, [attemptId]);

  const scheduleFlush = useCallback(() => {
    if (flushTimer.current) window.clearTimeout(flushTimer.current);
    flushTimer.current = window.setTimeout(() => void flush(), FLUSH_AFTER_MS);
  }, [flush]);

  useEffect(() => {
    const onLeave = () => {
      if (!queue.current.size) return;
      const items = [...queue.current.values()];
      queue.current.clear();
      try {
        void fetch('/api/exams/answers', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ attemptId, items }),
          keepalive: true,
        });
      } catch {}
    };
    window.addEventListener('pagehide', onLeave);
    document.addEventListener('visibilitychange', onLeave);
    return () => {
      window.removeEventListener('pagehide', onLeave);
      document.removeEventListener('visibilitychange', onLeave);
    };
  }, [attemptId]);

  useEffect(() => {
    if (!deadline) return;
    const end = new Date(deadline).getTime();
    // only submit on a timeout we actually witnessed. A deadline that had already
    // passed when the page opened must not fire a submit the moment it mounts.
    let armed = false;
    const tick = () => {
      const left = Math.max(0, Math.floor((end - Date.now()) / 1000));
      setRemaining(left);
      if (left > 0) {
        armed = true;
        return;
      }
      if (armed) void submit();
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [deadline]);

  async function submit() {
    if (submittingRef.current) return;
    submittingRef.current = true;
    try {
      await flush();
      const res = await fetch('/api/exams/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ attemptId }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.redirect) {
        router.push(data.redirect);
        return;
      }
      setNotice('التسليم ماحصلش. جرّب تاني بعد لحظة.');
    } catch {
      setNotice('التسليم ماحصلش. اتأكد من النت وجرّب تاني.');
    }
    submittingRef.current = false;
    setConfirming(false);
  }

  const isAnsweredAt = useCallback((i: number) => answered.has(i), [answered]);

  const answeredCount = answered.size;

  async function persist(position: number, questionId: string, patch: Partial<Answer>, kind: Kind) {
    play('answerSelect');
    const existing = answers[questionId] ?? { questionId, optionId: null, boolAnswer: null, essayText: '' };
    const merged = { ...existing, ...patch };
    setAnswers((prev) => ({ ...prev, [questionId]: merged }));
    setAnswered((prev) => new Set(prev).add(position));
    if (kind === 'mcq' || kind === 'true_false') {
      // one request: the answer goes with the check, so the mascot still reacts at once
      try {
        const res = await fetch('/api/exams/check', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ attemptId, questionId, optionId: merged.optionId, boolAnswer: merged.boolAnswer }),
        });
        if (res.status === 409) {
          setNotice('الوقت خلص. الإجابات اللي اتحفظت قبل كده هتتصحح، وأي إجابة بعد الوقت مش هتتحسب.');
          return;
        }
        const data = res.ok ? ((await res.json()) as { correct?: boolean | null }) : null;
        if (data && typeof data.correct === 'boolean') {
          react(data.correct ? 'happy' : 'angry');
          play(data.correct ? 'answerCorrect' : 'answerWrong');
        }
      } catch {
        // no network: keep it and let the batch retry do the save
        queue.current.set(questionId, merged);
        scheduleFlush();
      }
    } else {
      queue.current.set(questionId, merged);
      scheduleFlush();
    }
  }

  const KIND_LABEL: Record<Kind, string> = { mcq: 'اختياري', true_false: 'صح وغلط', essay: 'مقالي', qa: 'سؤال وجواب' };
  const KIND_ORDER: Kind[] = ['mcq', 'true_false', 'qa', 'essay'];

  const answeredByKind = useMemo(() => {
    const out: Record<string, { done: number; total: number }> = {};
    for (const kind of KIND_ORDER) out[kind] = { done: 0, total: 0 };
    index.forEach((item, i) => {
      const bucket = out[item.kind];
      if (!bucket) return;
      bucket.total += 1;
      if (answered.has(i)) bucket.done += 1;
    });
    return out;
  }, [answered, index]);

  const [tab, setTab] = useState<Kind>(() => index[0]?.kind ?? 'mcq');
  useEffect(() => {
    const kind = index[current]?.kind;
    if (kind) setTab(kind);
  }, [current, index]);

  const group = useMemo(() => index.map((item, i) => ({ item, i })).filter((x) => x.item.kind === tab), [index, tab]);
  const groupPos = Math.max(0, group.findIndex((x) => x.i === current));

  const pageQuestions = pages[currentPage];
  const q = pageQuestions?.[current % pageSize];
  const a = q ? answers[q.id] : undefined;
  const mm = remaining !== null ? Math.floor(remaining / 60) : null;
  const ss = remaining !== null ? remaining % 60 : null;

  const goTo = (i: number) => {
    const next = Math.max(0, Math.min(total - 1, i));
    setCurrent(next);
    try {
      window.sessionStorage.setItem(`kewex-exam-pos-${attemptId}`, String(next));
    } catch {}
  };

  return (
    <div className="mx-auto max-w-[880px]">
      {/* the runner's own chrome, in سند's material: a glass bar, the exam name,
          what is answered, the clock, and one submit. Every value below is the
          system's own (ground #141414, card var(--card-fill), accent hsl(var(--accent))). */}
      <header className="sticky top-0 z-20"
        style={{
          marginInline: '-16px',
          padding: '12px 20px',
          background: 'linear-gradient(180deg, rgba(30,30,32,.92) 0%, rgba(22,22,24,.88) 100%)',
          backdropFilter: 'blur(22px) saturate(150%)',
          WebkitBackdropFilter: 'blur(22px) saturate(150%)',
          borderBottom: '1px solid rgba(255,255,255,.10)',
        }}>
        <div className="mx-auto flex max-w-[880px] items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate" style={{ color: '#FFFFFF', fontSize: 15, fontWeight: 700, fontFamily: "'SanadBold','SanadDisplay',system-ui,sans-serif" }}>
              {examTitle}
            </p>
            <p className="mt-0.5" style={{ color: 'hsl(var(--muted-foreground))', fontSize: 12, fontFamily: "'SanadText','SanadDisplay',system-ui,sans-serif" }}>
              <span className="sanad-fig">{answeredCount}</span> من <span className="sanad-fig">{total}</span> اتجاوب
              {saving ? ' · بنحفظ' : ''}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {remaining !== null ? (
              <span className="inline-flex items-center gap-1.5 rounded-full"
                style={{
                  height: 32, paddingInline: 12,
                  background: remaining < 60 ? 'rgba(240,72,79,.16)' : 'rgba(49,108,241,.16)',
                  color: remaining < 60 ? '#FF9A9D' : '#C9D8FF',
                }}>
                <Clock className="h-3.5 w-3.5" strokeWidth={2.2} />
                <span className="sanad-fig" style={{ fontSize: 13, fontWeight: 700 }}>
                  {ar(String(mm).padStart(2, '0'))}:{ar(String(ss).padStart(2, '0'))}
                </span>
              </span>
            ) : null}
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="inline-flex items-center rounded-full"
              style={{ height: 32, paddingInline: 16, background: 'hsl(var(--accent))', color: '#FFFFFF', fontSize: 13, fontWeight: 700, fontFamily: "'SanadBold','SanadDisplay',system-ui,sans-serif" }}
            >
              تسليم
            </button>
          </div>
        </div>
        <div className="mx-auto mt-2 max-w-[880px]" style={{ height: 2, background: 'rgba(255,255,255,.10)' }}>
          <div style={{ height: '100%', width: `${(answeredCount / Math.max(1, total)) * 100}%`, background: 'hsl(var(--accent))', transition: 'width 500ms' }} />
        </div>
      </header>

      {notice ? (
        <div className="mt-3 rounded-[18px] border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-[12px] leading-7 text-amber-700 dark:text-amber-200">
          {notice}
        </div>
      ) : null}

      <div className="mt-3 flex flex-wrap gap-1.5">
        {KIND_ORDER.filter((kind) => (answeredByKind[kind]?.total ?? 0) > 0).map((kind) => {
          const bucket = answeredByKind[kind];
          const active = tab === kind;
          return (
            <button
              key={kind}
              type="button"
              onClick={() => {
                setTab(kind);
                const first = index.findIndex((item) => item.kind === kind);
                if (first >= 0) goTo(first);
              }}
              aria-pressed={active}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] transition-colors',
                active ? 'bg-lime/20 font-semibold text-lime-ink' : 'border border-tint/12 text-ivory/60 dark:border-ivory/12 dark:text-ivory/60',
              )}
            >
              <span>{KIND_LABEL[kind]}</span>
              <span className="num text-[11px] opacity-80">
                {bucket.done}/{bucket.total}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 rounded-[18px] px-5 py-6 sm:px-7 sm:py-7" style={{ background: 'var(--card-fill)', border: '1px solid rgba(255,255,255,.06)' }}>
        <div className="flex items-baseline justify-between">
          <span className="num text-[11px] text-muted">
            {KIND_LABEL[(q?.kind ?? tab) as Kind]} · سؤال {groupPos + 1} من {group.length || total}
          </span>
          <span className="num text-[11px] text-muted">{q?.points ?? 0} درجة</span>
        </div>

        {q ? (
          <>
            <h2 className="mt-3 text-[17px] leading-[1.7]" style={{ color: '#FFFFFF', fontWeight: 700, fontFamily: "'SanadBold','SanadDisplay',system-ui,sans-serif" }}>{q.prompt}</h2>
            <div className="mt-2">
              <ReportQuestion questionId={q.id} tone="quiet" />
            </div>

            <div className="mt-6 space-y-2.5">
              {q.kind === 'mcq'
                ? q.options.map((opt, i) => {
                    const active = a?.optionId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => void persist(current, q.id, { optionId: opt.id }, q.kind)}
                        className={cn(
                          'flex min-h-[60px] w-full items-center gap-3 rounded-[12px] border px-3.5 py-3 text-right text-[15px] leading-7 transition-colors duration-200',
                          active
                            ? 'border-[hsl(var(--accent))] bg-[rgba(49,108,241,.16)] text-white'
                            : 'border-[rgba(255,255,255,.10)] bg-[rgba(255,255,255,.04)] text-[rgba(255,255,255,.82)] hover:border-[rgba(255,255,255,.2)]',
                        )}
                      >
                        <span
                          className={cn(
                            'grid h-7 w-7 shrink-0 place-items-center rounded-[10px] text-[11.5px] font-bold transition-colors duration-200',
                            active ? 'bg-lime text-obsidian' : 'bg-tint/[0.08] text-ivory/55',
                          )}
                        >
                          {active ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : OPTION_MARKS[i] ?? i + 1}
                        </span>
                        <span className="min-w-0 flex-1">{opt.label}</span>
                      </button>
                    );
                  })
                : null}

              {q.kind === 'true_false' ? (
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { value: true, label: 'صح' },
                    { value: false, label: 'خطأ' },
                  ].map((opt) => {
                    const active = a?.boolAnswer === opt.value;
                    return (
                      <button
                        key={String(opt.value)}
                        type="button"
                        onClick={() => void persist(current, q.id, { boolAnswer: opt.value }, q.kind)}
                        className={cn(
                          'flex h-14 items-center justify-center gap-2 rounded-[18px] border text-[13.5px] font-semibold transition-all duration-200',
                          active
                            ? 'border-lavender/50 bg-[#202035] text-ivory shadow-[0_16px_40px_-26px_rgba(44,72,233,0.9)]'
                            : 'border-tint/12 bg-tint/[0.04] text-graphite hover:border-lavender/30 hover:bg-tint/[0.08] hover:text-ivory',
                        )}
                      >
                        <span
                          className={cn(
                            'grid h-6 w-6 place-items-center rounded-full transition-colors duration-200',
                            active ? 'bg-lime text-obsidian' : 'border border-tint/25 dark:border-ivory/30',
                          )}
                        >
                          {active ? <Check className="h-3 w-3" strokeWidth={3} /> : null}
                        </span>
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              ) : null}

              {(q.kind === 'essay' || q.kind === 'qa') ? (
                <textarea
                  value={a?.essayText ?? ''}
                  onChange={(e) => void persist(current, q.id, { essayText: e.target.value }, q.kind)}
                  rows={10}
                  placeholder="اكتب إجابتك هنا..."
                  className="w-full rounded-2xl border border-tint/12 bg-tint/[0.06] p-4 text-[13.5px] leading-8 text-ivory/80 focus:border-lime focus:bg-ink focus:outline-none dark:border-ivory/12 dark:bg-tint/[0.03] dark:text-ivory"
                />
              ) : null}
            </div>
          </>
        ) : (
          <div className="mt-4 space-y-3">
            <div className="h-4 w-3/4 animate-pulse rounded bg-tint/10" />
            <div className="h-4 w-1/2 animate-pulse rounded bg-tint/10" />
            <div className="mt-6 h-14 animate-pulse rounded-[18px] bg-tint/[0.06]" />
            <div className="h-14 animate-pulse rounded-[18px] bg-tint/[0.06]" />
          </div>
        )}
      </div>

      <div className="mt-6">
        <div className="mb-2 text-center" style={{ color: 'hsl(var(--muted-foreground))', fontSize: 11, fontFamily: "'SanadText','SanadDisplay',system-ui,sans-serif" }}>
          صفحة {currentPage + 1} من {Math.max(1, Math.ceil(total / pageSize))} · الأسئلة {currentPage * pageSize + 1}–{Math.min(total, (currentPage + 1) * pageSize)} من {total}
        </div>
        <div className="flex max-h-[38vh] flex-wrap items-center justify-center gap-1.5 overflow-y-auto overscroll-contain px-1 py-1">
          {group.map(({ item, i }) => {
            const done = isAnsweredAt(i);
            return (
              <button
                key={i}
                type="button"
                onClick={() => goTo(i)}
                aria-label={`سؤال ${i + 1}`}
                className={cn(
                  'h-7 w-7 rounded-[8px] text-[11px] transition-colors',
                  i === current
                    ? 'bg-[hsl(var(--accent))] text-white font-bold'
                    : done
                      ? 'bg-[rgba(49,108,241,.18)] text-[#C9D8FF]'
                      : 'border border-[rgba(255,255,255,.12)] text-[rgba(255,255,255,.5)]',
                )}
              >
                {i + 1}
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex items-center justify-between">
          <button
            type="button"
            onClick={() => goTo(group[Math.max(0, groupPos - 1)]?.i ?? current)}
            disabled={groupPos <= 0}
            className="inline-flex h-11 items-center gap-1.5 rounded-full px-4 text-[13px] disabled:opacity-35" style={{ border: '1px solid rgba(255,255,255,.14)', color: '#FFFFFF' }}
          >
            <ChevronRight className="h-4 w-4" /> السابق
          </button>
          <button
            type="button"
            onClick={() => goTo(group[Math.min(group.length - 1, groupPos + 1)]?.i ?? current)}
            disabled={groupPos >= group.length - 1}
            className="inline-flex h-11 items-center gap-1.5 rounded-full px-4 text-[13px] disabled:opacity-35" style={{ border: '1px solid rgba(255,255,255,.14)', color: '#FFFFFF' }}
          >
            التالي <ChevronLeft className="h-4 w-4" />
          </button>
        </div>
      </div>

      {confirming ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-5" style={{ background: 'rgba(8,8,10,.62)', backdropFilter: 'blur(6px)' }}>
          <div className="w-full max-w-sm rounded-[18px] p-5" style={{ background: 'var(--card-fill)', border: '1px solid rgba(255,255,255,.08)' }}>
            <h3 style={{ color: '#FFFFFF', fontSize: 17, fontWeight: 700, fontFamily: "'SanadBold','SanadDisplay',system-ui,sans-serif" }}>تسليم الاختبار؟</h3>
            <p className="mt-2" style={{ color: 'rgba(255,255,255,.62)', fontSize: 14, lineHeight: 1.7, fontFamily: "'SanadText','SanadDisplay',system-ui,sans-serif" }}>
              أجبت عن <span className="sanad-fig">{answeredCount}</span> من <span className="sanad-fig">{total}</span> سؤالًا. بعد التسليم لا يمكن الرجوع.
            </p>
            <div className="mt-5 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  play('examEnd');
                  void submit();
                }}
                className="inline-flex h-11 items-center rounded-full px-5 text-[14px]" style={{ background: 'hsl(var(--accent))', color: '#FFFFFF', fontWeight: 700, fontFamily: "'SanadBold','SanadDisplay',system-ui,sans-serif" }}
              >
                تأكيد التسليم
              </button>
              <button type="button" onClick={() => setConfirming(false)} className="h-11 rounded-full px-4" style={{ border: '1px solid rgba(255,255,255,.16)', color: '#FFFFFF', fontSize: 14 }}>
                رجوع
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
