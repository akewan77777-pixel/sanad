'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, Search } from 'lucide-react';

export type ExamItem = {
  id: string; title: string; kind: string; duration_minutes: number | null;
  questions: string; attempts: string; best: string | null; in_progress: string;
};
export type Group = { id: string; name: string; slug: string; accent: string | null; exams: ExamItem[] };

const AR = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
const ar = (n: number | string) => String(n).replace(/\d/g, (d) => AR[Number(d)]);
const KIND: Record<string, string> = { mcq: 'اختيار من متعدد', tf: 'صح وغلط', essay: 'مقالي', qa: 'سؤال وجواب' };

/* الاختبارات — the list, its search, its subject filter, the empty subjects behind
   one control, and the admin's way into a subject. Same behaviour as the old
   component; the surface is the system's. */
export function SanadExams({ groups, isAdmin }: { groups: Group[]; isAdmin: boolean }) {
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [showEmpty, setShowEmpty] = useState(false);

  const total = useMemo(() => groups.reduce((n, g) => n + g.exams.length, 0), [groups]);

  const searched = useMemo(() => {
    const term = query.trim();
    if (!term) return groups;
    return groups
      .map((g) => ({ ...g, exams: g.exams.filter((e) => e.title.includes(term) || g.name.includes(term)) }))
      .filter((g) => g.exams.length > 0 || g.name.includes(term));
  }, [groups, query]);

  const filtered = filter === 'all' ? searched : searched.filter((g) => g.id === filter);
  const withExams = filtered.filter((g) => g.exams.length > 0);
  const emptyGroups = filtered.filter((g) => g.exams.length === 0);

  return (
    <>
      <div className="ref-rise ref-rise-3" style={{ marginTop: 'var(--sp-3)' }}>
        <label className="flex items-center rounded-[var(--r-pill)]"
          style={{ height: 'var(--search-h)', background: '#000000', padding: '0 var(--sp-5)' }}>
          <Search size={20} strokeWidth={2.2} className="shrink-0" style={{ color: 'var(--search-ink)' }} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ابحث في الاختبارات…" aria-label="ابحث في الاختبارات"
            className="type-body flex-1 bg-transparent outline-none"
            style={{ color: '#FFFFFF', marginInlineStart: 'var(--sp-3)', caretColor: 'hsl(var(--accent))' }} />
        </label>
      </div>

      <div className="flex overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{ gap: 'var(--sp-2)', marginTop: 'var(--sp-3)', marginInline: 'calc(var(--page-margin) * -1)', paddingInline: 'var(--page-margin)' }}>
        {[{ id: 'all', name: 'الكل', n: total }, ...groups.filter((g) => g.exams.length > 0).map((g) => ({ id: g.id, name: g.name, n: g.exams.length }))].map((c) => {
          const on = filter === c.id;
          return (
            <button key={c.id} type="button" onClick={() => setFilter(c.id)}
              className="type-caption shrink-0 whitespace-nowrap rounded-[var(--r-pill)]"
              style={{
                padding: 'var(--sp-2) var(--sp-4)',
                background: on ? 'hsl(var(--accent))' : 'var(--card-fill)',
                color: on ? '#FFFFFF' : 'hsl(var(--muted-foreground))',
                fontWeight: on ? 700 : 400,
              }}>
              {c.name} <span className="sanad-fig" style={{ opacity: .8 }}>{ar(c.n)}</span>
            </button>
          );
        })}
      </div>

      {withExams.length === 0 && (
        <div style={{ marginTop: 'var(--sp-4)', background: 'var(--card-fill)', borderRadius: 'var(--r-tile)', padding: 'var(--card-pad)' }}>
          <p className="type-title" style={{ color: '#FFFFFF' }}>مفيش اختبارات هنا</p>
          <p className="type-caption mt-1.5" style={{ color: 'hsl(var(--muted-foreground))' }}>جرّب مادة تانية، أو امسح البحث.</p>
        </div>
      )}

      {withExams.map((g, gi) => (
        <section key={g.id} style={{ marginTop: gi === 0 ? 'var(--sp-4)' : 'var(--section-gap)' }}>
          <div className="flex items-baseline justify-between">
            <h2 className="type-heading" style={{ color: '#FFFFFF' }}>{g.name}</h2>
            {isAdmin && <Link href={`/admin/subjects/${g.id}`} className="type-micro" style={{ color: '#9DBAFF' }}>إدارة المادة</Link>}
          </div>
          <div className="mt-[var(--sp-3)] overflow-hidden divide-y divide-[rgba(255,255,255,.07)]"
            style={{ background: 'var(--card-fill)', borderRadius: 'var(--r-tile)' }}>
            {g.exams.map((e, i) => {
              const running = Number(e.in_progress) > 0;
              const best = e.best ? Number(e.best) : null;
              return (
                <Link key={e.id} href={`/exams/${e.id}`} className="flex w-full items-center text-start"
                  style={{ padding: i === 0 ? 'var(--sp-4) var(--card-pad) var(--sp-3)' : 'var(--sp-3) var(--card-pad)', gap: 'var(--sp-3)', minHeight: 'var(--row-h-sm)' }}>
                  <span className="sanad-object shrink-0 select-none" aria-hidden
                    style={{ width: 'var(--row-obj)', height: 'var(--row-obj)', ['--obj' as string]: 'url(/icons/clipboard.webp)' }} />
                  <span className="min-w-0 flex-1">
                    <span className="type-body block truncate" style={{ color: '#FFFFFF', fontWeight: 700, fontFamily: "'SanadBold', 'SanadDisplay', system-ui, sans-serif" }}>
                      {e.title}
                    </span>
                    <span className="type-micro mt-1 block truncate" style={{ color: 'hsl(var(--muted-foreground))' }}>
                      {[KIND[e.kind] ?? e.kind, `${ar(e.questions)} سؤال`, e.duration_minutes ? `${ar(e.duration_minutes)} دقيقة` : null,
                        Number(e.attempts) > 0 ? `${ar(e.attempts)} محاولة` : null].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                  {running ? (
                    <span className="type-micro shrink-0 rounded-[var(--r-pill)]" style={{ padding: 'var(--sp-1) var(--sp-3)', background: 'rgba(245,179,42,.16)', color: '#F5C462' }}>شغال</span>
                  ) : best !== null ? (
                    <span className="sanad-fig type-body shrink-0" style={{ color: '#FFFFFF' }}>{ar(best)}٪</span>
                  ) : (
                    <ChevronLeft size={18} strokeWidth={2.2} style={{ color: 'hsl(var(--muted-foreground))' }} />
                  )}
                </Link>
              );
            })}
          </div>
        </section>
      ))}

      {emptyGroups.length > 0 && (
        <div style={{ marginTop: 'var(--sp-4)' }}>
          <button type="button" onClick={() => setShowEmpty((v) => !v)} className="type-micro" style={{ color: 'hsl(var(--accent))' }}>
            {showEmpty ? 'اخفي المواد اللي مفيهاش اختبارات' : `مواد مفيهاش اختبارات (${ar(emptyGroups.length)})`}
          </button>
          {showEmpty && (
            <ul className="mt-[var(--sp-2)] space-y-[var(--sp-1)]">
              {emptyGroups.map((g) => (
                <li key={g.id} className="type-caption" style={{ color: 'hsl(var(--muted-foreground))' }}>{g.name}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </>
  );
}
