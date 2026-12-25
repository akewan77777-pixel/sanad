import type { Metadata } from 'next';
import { RefreshCw, WifiOff } from 'lucide-react';
import { SanadHeader } from '@/components/sanad-header';
import { SanadNav } from '@/components/sanad-nav';
import { SubjectSearch } from '@/components/subject-search';

export const metadata: Metadata = { title: 'المواد', robots: { index: false } };

/* the seven subjects, each with the object it wears everywhere in the app.
   Fluent Emoji 3D, MIT, licence in public/icons/fluentui-emoji-LICENSE.txt */
const SUBJECTS = [
  { name: 'المحاسبة', icon: 'abacus' },
  { name: 'الرياضة', icon: 'soccer_ball' },
  { name: 'القانون', icon: 'balance_scale' },
  { name: 'الإدارة', icon: 'briefcase' },
  { name: 'الاقتصاد', icon: 'money_bag' },
  { name: 'السلوك التنظيمي', icon: 'handshake' },
  { name: 'الحاسب الآلي', icon: 'laptop' },
];

const arDigits = (n: number) => new Intl.NumberFormat('ar-EG').format(n);

type State = 'empty' | 'loading' | 'error';

const Arrow = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="var(--disc-dark-ink)" strokeWidth="1.7" strokeLinecap="square"
    style={{ width: 'var(--arrow)', height: 'var(--arrow)' }}>
    <path d="M6.5 17.5 17.5 6.5" />
    <path d="M8 6.5h9.5V16" />
  </svg>
);

function Object({ icon }: { icon: string }) {
  return (
    <span
      className="sanad-object shrink-0 select-none"
      aria-hidden
      style={{ width: 'var(--object)', height: 'var(--object)', ['--obj' as string]: `url(/icons/${icon}.webp)` }}
    />
  );
}

function SubjectCard({ name, icon, loading }: { name: string; icon: string; loading?: boolean }) {
  return (
    <a
      href="#"
      className="sanad-card sanad-card-dark flex flex-col justify-between"
      style={{ height: 'var(--card-h-subject)', padding: 'var(--card-pad)' }}
    >
      <div className="flex items-start justify-between">
        <Object icon={icon} />
        <span
          className="grid place-items-center rounded-full"
          style={{ width: 'var(--disc)', height: 'var(--disc)', background: 'var(--disc-dark)' }}
        >
          <Arrow />
        </span>
      </div>
      <div>
        {loading ? (
          <span className="skel block" style={{ height: 'var(--fs-title)', width: '70%' }} />
        ) : (
          <p style={{ color: '#FFFFFF', fontSize: 'var(--fs-body)', lineHeight: 1.25, fontWeight: 700, fontFamily: "'SanadBold', 'SanadDisplay', system-ui, sans-serif" }}>{name}</p>
        )}
        <p className="type-micro mt-1" style={{ color: 'hsl(var(--muted-foreground))' }}>
          {loading ? '— —' : '0 محاضرة · 0 اختبار'}
        </p>
      </div>
    </a>
  );
}

export default async function Subjects({ searchParams }: { searchParams: Promise<{ state?: string; inset?: string }> }) {
  const { state: raw, inset: rawInset } = (await searchParams) ?? {};
  const state: State = raw === 'loading' || raw === 'error' ? raw : 'empty';
  const loading = state === 'loading';
  const error = state === 'error';
  const inset = Math.max(0, Math.min(120, Number(rawInset) || 0));
  const grid = error ? [] : SUBJECTS.slice(0, 6);
  const wide = error ? null : SUBJECTS[6];

  return (
    <div data-palette="blue" className="sanad-page min-h-dvh" style={{ background: 'var(--ground)' }}>
      <main
        className="relative mx-auto min-h-dvh w-full max-w-[430px] overflow-x-hidden"
        style={{ padding: `calc(var(--row-gap) + ${inset}px) var(--page-margin) calc(var(--nav-h) + var(--sp-4))` }}
      >
        <div className="ref-rise">
          <SanadHeader line="مفيش محاضرات في أي مادة لسه" loading={loading} error={error} />
        </div>

        <div className="ref-rise ref-rise-3 flex items-baseline justify-between" style={{ marginTop: 'var(--section-gap)' }}>
          <h1 className="type-heading" style={{ color: '#FFFFFF' }}>المواد</h1>
          <span className="type-micro" style={{ color: 'hsl(var(--muted-foreground))' }}>{arDigits(SUBJECTS.length)} مواد</span>
        </div>

        <SubjectSearch subjects={SUBJECTS} loading={loading} />

        <SanadNav active="المواد" />
      </main>
    </div>
  );
}
