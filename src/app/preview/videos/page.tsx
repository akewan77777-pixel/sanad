import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronLeft, Play } from 'lucide-react';
import { SanadHeader } from '@/components/sanad-header';
import { SanadNav } from '@/components/sanad-nav';
import { Chip, Chips, Empty, ListCard, Screen, ar, nameInk, readInset, readState } from '@/components/sanad/ui';
import { SUBJECTS } from '@/app/preview/subjects-data';

export const metadata: Metadata = { title: 'المحاضرات', robots: { index: false } };

const ROWS = [
  { title: 'محاضرة ١', meta: 'المحاسبة · ١٢:٤٠', done: 1 },
  { title: 'محاضرة ٢', meta: 'المحاسبة · ٠٨:١٥', done: 0 },
  { title: 'محاضرة ٣', meta: 'الرياضة · ٢١:٠٥', done: 0.42 },
  { title: 'محاضرة ٤', meta: 'القانون · ٠٩:٣٠', done: 0 },
];

function LectureRow({ title, meta, done, first }: { title: string; meta: string; done: number; first?: boolean }) {
  return (
    <Link href="/preview/videos/1" className="flex w-full items-center text-start"
      style={{ padding: first ? 'var(--sp-4) var(--card-pad) var(--sp-3)' : 'var(--sp-3) var(--card-pad)', gap: 'var(--sp-3)' }}>
      <span className="relative shrink-0 overflow-hidden" style={{ width: 'var(--thumb)', height: 'calc(var(--thumb) * 0.5625)', background: '#2B2B2B', borderRadius: 'var(--r-tile)' }}>
        <span className="grid h-full w-full place-items-center" style={{ color: 'rgba(255,255,255,.9)' }}>
          <Play size={18} strokeWidth={2.4} fill="currentColor" />
        </span>
        {done > 0 && (
          <span className="absolute inset-x-0 bottom-0" style={{ height: '3px', background: 'rgba(255,255,255,.18)' }} aria-hidden>
            <span style={{ display: 'block', width: `${done * 100}%`, height: '100%', background: 'hsl(var(--accent))' }} />
          </span>
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="type-body block truncate" style={nameInk}>{title}</span>
        <span className="type-micro mt-1 block truncate" style={{ color: 'hsl(var(--muted-foreground))' }}>
          {done === 1 ? `${meta} · اتفرجت عليها` : meta}
        </span>
      </span>
      <ChevronLeft size={20} strokeWidth={2.2} className="shrink-0" style={{ color: 'hsl(var(--muted-foreground))' }} />
    </Link>
  );
}

export default async function Videos({ searchParams }: {
  searchParams: Promise<{ state?: string; subject?: string; inset?: string }>;
}) {
  const sp = (await searchParams) ?? {};
  const state = readState(sp.state);
  const inset = readInset(sp.inset);
  const full = state === 'full';
  const subject = SUBJECTS.find((s) => s.slug === sp.subject);
  const rows = subject ? ROWS.filter((r) => r.meta.startsWith(subject.name)) : ROWS;

  return (
    <div data-palette="blue" className="sanad-page min-h-dvh" style={{ background: 'var(--ground)' }}>
      <Screen inset={inset}>
        <div className="ref-rise">
          <SanadHeader line={full ? `${ar(4)} محاضرات متاحة` : 'مفيش محاضرات لسه'} loading={state === 'loading'} error={state === 'error'} />
        </div>

        <div className="ref-rise ref-rise-2 flex items-baseline justify-between" style={{ marginTop: 'var(--sp-5)' }}>
          <h1 className="type-heading" style={{ color: '#FFFFFF' }}>المحاضرات</h1>
          <span className="type-micro" style={{ color: 'hsl(var(--muted-foreground))' }}>{full ? `${ar(4)} محاضرات` : '٠'}</span>
        </div>

        <div className="ref-rise ref-rise-3" style={{ marginTop: 'var(--sp-3)' }}>
          <Chips>
            <Chip label="كل المواد" href={`/preview/videos?state=${state}`} active={!subject} />
            {SUBJECTS.map((s) => (
              <Chip key={s.slug} label={s.name} href={`/preview/videos?state=${state}&subject=${s.slug}`} active={subject?.slug === s.slug} />
            ))}
          </Chips>
        </div>

        <div className="ref-rise ref-rise-4" style={{ marginTop: 'var(--sp-4)' }}>
          {state === 'error' ? (
            <Empty title="مش قادر أجيب المحاضرات" body="النت اتقطع. المحاضرات اللي اتفرجت عليها محفوظة عندك." />
          ) : !full ? (
            <Empty title="مفيش محاضرات لسه" body="أول ما الإدارة تنشر محاضرة، هتلاقيها هنا." />
          ) : rows.length === 0 ? (
            <Empty title="مفيش محاضرات في المادة دي" body="اختار مادة تانية من فوق." />
          ) : (
            <ListCard>
              {rows.map((r, i) => <LectureRow key={r.title} {...r} first={i === 0} />)}
            </ListCard>
          )}
        </div>

        <SanadNav active="الرئيسية" />
      </Screen>
    </div>
  );
}
