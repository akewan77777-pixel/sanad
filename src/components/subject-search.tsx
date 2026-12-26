'use client';

import { useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';

import type { Subject } from '@/app/preview/subjects-data';
export type { Subject };

const Arrow = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="var(--disc-dark-ink)" strokeWidth="1.7" strokeLinecap="square"
    style={{ width: 'var(--arrow)', height: 'var(--arrow)' }}>
    <path d="M6.5 17.5 17.5 6.5" />
    <path d="M8 6.5h9.5V16" />
  </svg>
);

const Object = ({ icon }: { icon: string }) => (
  <span
    className="sanad-object shrink-0 select-none"
    aria-hidden
    style={{ width: 'var(--object)', height: 'var(--object)', ['--obj' as string]: `url(/icons/${icon}.webp)` }}
  />
);

/* the name never breaks inside a word: it wraps at its space or not at all */
const nameStyle: React.CSSProperties = {
  color: '#FFFFFF',
  fontSize: 'var(--fs-body)',
  lineHeight: 1.25,
  fontWeight: 700,
  fontFamily: "'SanadBold', 'SanadDisplay', system-ui, sans-serif",
  overflowWrap: 'normal',
  wordBreak: 'normal',
  hyphens: 'none',
};

function Card({ s, loading }: { s: Subject; loading?: boolean }) {
  return (
    <a href={`/preview/subjects/${s.slug}`} className="sanad-card sanad-card-dark flex flex-col justify-between" style={{ height: 'var(--card-h-subject)', padding: 'var(--card-pad)' }}>
      <div className="flex items-start justify-between">
        <Object icon={s.icon} />
        <span className="grid place-items-center rounded-full" style={{ width: 'var(--disc)', height: 'var(--disc)', background: 'var(--disc-dark)' }}>
          <Arrow />
        </span>
      </div>
      <div>
        {loading ? <span className="skel block" style={{ height: 'var(--fs-body)', width: '70%' }} /> : <p style={nameStyle}>{s.name}</p>}
        <p className="type-micro mt-1" style={{ color: 'hsl(var(--muted-foreground))' }}>{loading ? '— —' : '0 محاضرة · 0 اختبار'}</p>
      </div>
    </a>
  );
}

const AR = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
const arDigits = (n: number) => String(n).replace(/\d/g, (d) => AR[Number(d)]);

export function SubjectSearch({ subjects, loading, count }: { subjects: Subject[]; loading?: boolean; count: number }) {
  const [q, setQ] = useState('');
  const query = q.trim();
  const shown = query ? subjects.filter((s) => s.name.includes(query)) : subjects;
  const grid = query ? shown : shown.slice(0, 6);
  const wide = query ? null : shown[6];

  return (
    <>
      <div className="ref-rise ref-rise-2" style={{ marginTop: 'var(--sp-4)' }}>
        <label className="flex items-center rounded-[var(--r-pill)]" style={{ height: 'var(--search-h)', background: '#000000', padding: '0 var(--sp-2) 0 var(--sp-5)' }}>
          <Search size={20} strokeWidth={2.2} className="shrink-0" style={{ color: 'var(--search-ink)' }} />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="ابحث في المواد…"
            aria-label="ابحث في المواد"
            className="type-body flex-1 bg-transparent outline-none"
            style={{ color: '#FFFFFF', marginInlineStart: 'var(--sp-3)', caretColor: 'hsl(var(--accent))' }}
          />
          <span className="grid shrink-0 place-items-center rounded-full" style={{ width: 'var(--filter-disc)', height: 'var(--filter-disc)', background: '#1C1C1C', color: '#FFFFFF' }}>
            <SlidersHorizontal size={18} strokeWidth={2} />
          </span>
        </label>
      </div>

      <div className="ref-rise ref-rise-3 flex items-baseline justify-between" style={{ marginTop: 'var(--section-gap)' }}>
        <h1 className="type-heading" style={{ color: '#FFFFFF' }}>المواد</h1>
        <span className="type-micro" style={{ color: 'hsl(var(--muted-foreground))' }}>{arDigits(count)} مواد</span>
      </div>

      <div className="ref-rise ref-rise-4 grid grid-cols-2" style={{ marginTop: 'var(--sp-3)', gap: 'var(--card-gap)' }}>
        {grid.map((s) => <Card key={s.name} s={s} loading={loading} />)}
      </div>

      {query && shown.length === 0 && (
        <div className="sanad-card sanad-card-dark mt-[var(--card-gap)] flex flex-col justify-center" style={{ padding: 'var(--card-pad)' }}>
          <p style={nameStyle}>مفيش مادة بالاسم ده</p>
          <p className="type-micro mt-1" style={{ color: 'hsl(var(--muted-foreground))' }}>جرّب جزء من الاسم.</p>
        </div>
      )}

      {wide && (
        <a href={`/preview/subjects/${wide.slug}`} className="sanad-card sanad-card-dark ref-rise ref-rise-5 mt-[var(--card-gap)] flex items-center justify-between" style={{ height: 'var(--row-h)', padding: 'var(--card-pad)', gap: 'var(--sp-3)' }}>
          <div className="flex min-w-0 items-center" style={{ gap: 'var(--sp-3)' }}>
            <Object icon={wide.icon} />
            <div className="min-w-0">
              {loading ? <span className="skel block" style={{ height: 'var(--fs-body)', width: '90px' }} /> : <p style={nameStyle}>{wide.name}</p>}
              <p className="type-micro mt-1" style={{ color: 'hsl(var(--muted-foreground))' }}>0 محاضرة · 0 اختبار</p>
            </div>
          </div>
          <span className="grid shrink-0 place-items-center rounded-full" style={{ width: 'var(--disc)', height: 'var(--disc)', background: 'var(--disc-dark)' }}>
            <Arrow />
          </span>
        </a>
      )}
    </>
  );
}
