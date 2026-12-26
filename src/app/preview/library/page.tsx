import type { Metadata } from 'next';
import { SanadHeader } from '@/components/sanad-header';
import { SanadNav } from '@/components/sanad-nav';
import { Chip, Chips, Empty, ListCard, Row, Screen, ar, readInset, readState } from '@/components/sanad/ui';
import { SUBJECTS } from '@/app/preview/subjects-data';

export const metadata: Metadata = { title: 'الملخصات', robots: { index: false } };

/* numbered placeholders until the admin publishes: no invented titles */
const ROWS = [
  { title: 'ملخص ١', meta: 'المحاسبة · ١٢ صفحة · PDF' },
  { title: 'ملخص ٢', meta: 'المحاسبة · ٦ صفحات · PDF' },
  { title: 'ملخص ٣', meta: 'الرياضة · ٩ صفحات · PDF' },
  { title: 'ملخص ٤', meta: 'القانون · ٤ صفحات · PDF' },
];

export default async function Library({ searchParams }: {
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
          <SanadHeader line={full ? `${ar(7)} ملخصات منشورة` : 'مفيش ملخصات لسه'} loading={state === 'loading'} error={state === 'error'} />
        </div>

        <div className="ref-rise ref-rise-2 flex items-baseline justify-between" style={{ marginTop: 'var(--sp-5)' }}>
          <h1 className="type-heading" style={{ color: '#FFFFFF' }}>الملخصات</h1>
          <span className="type-micro" style={{ color: 'hsl(var(--muted-foreground))' }}>{full ? `${ar(7)} ملخصات` : '٠'}</span>
        </div>

        <div className="ref-rise ref-rise-3" style={{ marginTop: 'var(--sp-3)' }}>
          <Chips>
            <Chip label="كل المواد" href={`/preview/library?state=${state}`} active={!subject} />
            {SUBJECTS.map((s) => (
              <Chip key={s.slug} label={s.name} href={`/preview/library?state=${state}&subject=${s.slug}`} active={subject?.slug === s.slug} />
            ))}
          </Chips>
        </div>

        <div className="ref-rise ref-rise-4" style={{ marginTop: 'var(--sp-4)' }}>
          {state === 'error' ? (
            <Empty title="مش قادر أجيب الملخصات" body="النت اتقطع قبل ما الملفات توصل. جرّب تاني." />
          ) : !full ? (
            <Empty title="مفيش ملخصات لسه" body="أول ما الإدارة تنشر ملخص، هيظهر هنا على طول." />
          ) : rows.length === 0 ? (
            <Empty title="مفيش ملخصات في المادة دي" body="اختار مادة تانية، أو شوف كل المواد." />
          ) : (
            <ListCard>
              {rows.map((r, i) => (
                <Row key={r.title} obj="memo" title={r.title} meta={r.meta} first={i === 0} href="/preview/library/1" />
              ))}
            </ListCard>
          )}
        </div>

        <SanadNav active="المواد" />
      </Screen>
    </div>
  );
}
