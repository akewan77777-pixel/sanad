import type { Metadata } from 'next';
import Link from 'next/link';
import { SanadHeader } from '@/components/sanad-header';
import { SanadNav } from '@/components/sanad-nav';
import { Chip, Chips, Empty, ListCard, Screen, ar, nameInk, readInset, readState } from '@/components/sanad/ui';
import { SUBJECTS } from '@/app/preview/subjects-data';

export const metadata: Metadata = { title: 'الأخطاء', robots: { index: false } };

/* the mistakes bank: every wrong answer, kept so it gets looked at again */
const ROWS = [
  { q: 'السؤال اللي غلطت فيه بيظهر هنا بنصه، لحد ما تراجعه وتعديه.', meta: 'المحاسبة · اختبار ١' },
  { q: 'وسؤال تاني من اختبار تاني، بنفس الطول ده بالظبط.', meta: 'الرياضة · اختبار ٢' },
];

export default async function Mistakes({ searchParams }: {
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
          <SanadHeader line={full ? `${ar(2)} أخطاء محتاجة مراجعة` : 'مفيش أخطاء مسجلة'} loading={state === 'loading'} error={state === 'error'} />
        </div>

        <div className="ref-rise ref-rise-2 flex items-baseline justify-between" style={{ marginTop: 'var(--sp-5)' }}>
          <h1 className="type-heading" style={{ color: '#FFFFFF' }}>الأخطاء</h1>
          <span className="type-micro" style={{ color: 'hsl(var(--muted-foreground))' }}>{full ? `${ar(2)}` : '٠'}</span>
        </div>

        <div className="ref-rise ref-rise-3" style={{ marginTop: 'var(--sp-3)' }}>
          <Chips>
            <Chip label="كل المواد" href={`/preview/mistakes?state=${state}`} active={!subject} />
            {SUBJECTS.map((s) => (
              <Chip key={s.slug} label={s.name} href={`/preview/mistakes?state=${state}&subject=${s.slug}`} active={subject?.slug === s.slug} />
            ))}
          </Chips>
        </div>

        <div className="ref-rise ref-rise-4" style={{ marginTop: 'var(--sp-4)' }}>
          {state === 'error' ? (
            <Empty title="مش قادر أجيب الأخطاء" body="الاتصال اتقطع قبل ما القايمة توصل. جرّب تاني." />
          ) : !full ? (
            <Empty title="مفيش أخطاء مسجلة" body="كل سؤال تغلط فيه بيتسجل هنا، تراجعه قبل الاختبار اللي بعده." />
          ) : rows.length === 0 ? (
            <Empty title="مفيش أخطاء في المادة دي" body="اختار مادة تانية من فوق." />
          ) : (
            <ListCard>
              {rows.map((r, i) => (
                <div key={r.q} className="flex items-center" style={{ padding: i === 0 ? 'var(--sp-4) var(--card-pad) var(--sp-3)' : 'var(--sp-3) var(--card-pad)', gap: 'var(--sp-3)' }}>
                  <div className="min-w-0 flex-1">
                    <p className="type-body" style={{ ...nameInk, lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {r.q}
                    </p>
                    <p className="type-micro mt-1" style={{ color: 'hsl(var(--muted-foreground))' }}>{r.meta}</p>
                  </div>
                  <Link href="/preview/exams/1/run?state=full" className="type-caption shrink-0 rounded-[var(--r-pill)]"
                    style={{ padding: 'var(--sp-2) var(--sp-3)', border: '1px solid rgba(255,255,255,.16)', color: '#FFFFFF' }}>
                    راجع
                  </Link>
                </div>
              ))}
            </ListCard>
          )}
        </div>

        <SanadNav active="الرئيسية" />
      </Screen>
    </div>
  );
}
