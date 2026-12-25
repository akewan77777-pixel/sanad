'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ArrowLeft } from './icons/ArrowLeft';
import { ExamStack } from './exam-stack';

export type SubjectExam = {
  id: string;
  title: string;
  kind: string;
  duration_minutes: number | null;
  questions: string;
  attempts: string;
  best: string | null;
  in_progress: string;
};

export type SubjectGroup = {
  id: string;
  name: string;
  slug: string;
  accent: string | null;
  exams: SubjectExam[];
};

const TINTS = ['99,140,255', '140,110,255', '80,150,255', '160,110,235', '110,130,255'];

const KIND_LABEL: Record<string, string> = {
  mcq: 'اختيار من متعدد',
  true_false: 'صح / خطأ',
  essay: 'مقالي',
  mixed: 'مختلط',
};

export function ExamsBySubject({ groups, isAdmin }: { groups: SubjectGroup[]; isAdmin: boolean }) {
  const [filter, setFilter] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [showEmpty, setShowEmpty] = useState(false);

  const total = useMemo(() => groups.reduce((sum, g) => sum + g.exams.length, 0), [groups]);

  // unsolved first inside every subject, then the ones he already sat
  const ordered = useMemo(
    () =>
      groups.map((g) => ({
        ...g,
        exams: [...g.exams].sort((a, b) => {
          const ua = Number(a.attempts) > 0 ? 1 : 0;
          const ub = Number(b.attempts) > 0 ? 1 : 0;
          if (ua !== ub) return ua - ub;
          return 0;
        }),
      })),
    [groups],
  );

  const term = query.trim();
  const searched = useMemo(() => {
    if (!term) return ordered;
    return ordered
      .map((g) => ({ ...g, exams: g.exams.filter((e) => e.title.includes(term) || g.name.includes(term)) }))
      .filter((g) => g.exams.length > 0 || g.name.includes(term));
  }, [ordered, term]);

  const filtered = filter === 'all' ? searched : searched.filter((g) => g.id === filter);
  const withExams = filtered.filter((g) => g.exams.length > 0);
  const emptyGroups = filtered.filter((g) => g.exams.length === 0);

  return (
    <div className="mt-6">
      <label className="glass-soft mb-3 flex h-11 items-center gap-2 rounded-2xl px-3.5">
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-ivory/40" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="دوّر على اختبار"
          className="min-w-0 flex-1 bg-transparent text-[12.5px] text-ivory placeholder:text-ivory/35 focus:outline-none"
        />
        {term ? (
          <button type="button" onClick={() => setQuery('')} aria-label="مسح البحث" className="text-ivory/40 hover:text-ivory">
            ✕
          </button>
        ) : null}
      </label>

      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <Chip active={filter === 'all'} onClick={() => setFilter('all')} label="الكل" count={total} />
        {groups
          .filter((g) => g.exams.length > 0)
          .map((g) => (
            <Chip key={g.id} active={filter === g.id} onClick={() => setFilter(g.id)} label={g.name} count={g.exams.length} />
          ))}
      </div>

      <div className="mt-8 space-y-10">
        {withExams.map((group) => (
          <section key={group.id} aria-label={group.name}>
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#5B6CFF]" />
                <h2 className="truncate text-[14.5px] font-semibold text-ivory">{group.name}</h2>
              </div>
              <span className="num shrink-0 text-[11px] text-ivory/45" dir="rtl">
                {group.exams.length} اختبار
              </span>
            </div>
            <ExamStack exams={group.exams} subject={group.name} />
          </section>
        ))}

        {withExams.length === 0 ? (
          <p className="glass-soft rounded-[24px] px-5 py-6 text-center text-[12.5px] text-ivory/55">
            {term ? `مفيش اختبار بالاسم «${term}».` : 'مفيش اختبارات في القسم ده.'}
          </p>
        ) : null}

        {emptyGroups.length > 0 ? (
          <div className="glass-soft overflow-hidden rounded-[24px]">
            <button
              type="button"
              onClick={() => setShowEmpty((v) => !v)}
              aria-expanded={showEmpty}
              className="flex w-full items-center justify-between gap-3 px-5 py-4 text-start"
            >
              <span className="text-[12.5px] text-ivory/60">
                <span className="num">{emptyGroups.length}</span> {emptyGroups.length === 1 ? 'مادة' : 'مواد'} لسه مفيهاش اختبارات
              </span>
              <svg
                viewBox="0 0 24 24"
                className={`h-4 w-4 shrink-0 text-ivory/40 transition-transform duration-300 ${showEmpty ? 'rotate-180' : ''}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>
            {showEmpty ? (
              <ul className="border-t border-ivory/10 px-5 py-2">
                {emptyGroups.map((g) => (
                  <li key={g.id} className="flex items-center justify-between gap-3 py-2">
                    <span className="truncate text-[12px] text-ivory/65">{g.name}</span>
                    {isAdmin ? (
                      <Link href={`/admin/subjects/${g.id}`} className="shrink-0 text-[11px] font-semibold text-[#8FA0FF]">
                        أضف اختبار
                      </Link>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function Chip({
  active,
  onClick,
  label,
  count,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-[12px] font-semibold transition-colors ${
        active
          ? 'bg-[linear-gradient(135deg,#4F6BFF_0%,#7C5CFF_100%)] text-white shadow-[0_14px_34px_-16px_rgba(79,107,255,0.8)]'
          : 'glass-soft text-ivory/70 hover:text-ivory'
      }`}
    >
      <span>{label}</span>
      <span className={`num text-[10px] ${active ? 'text-white/70' : 'text-ivory/40'}`} dir="rtl">
        {count}
      </span>
    </button>
  );
}
