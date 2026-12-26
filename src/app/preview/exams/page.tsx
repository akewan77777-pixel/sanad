import type { Metadata } from 'next';
import Link from 'next/link';
import { Check, ChevronLeft } from 'lucide-react';
import { SanadHeader } from '@/components/sanad-header';
import { SanadNav } from '@/components/sanad-nav';
import { Empty, ListCard, Obj, Screen, ar, nameInk, readInset, readState } from '@/components/sanad/ui';

export const metadata: Metadata = { title: 'الاختبارات', robots: { index: false } };

const AVAILABLE = [
  { title: 'اختبار ١', meta: 'المحاسبة · ١٠ أسئلة · ١٥ دقيقة' },
  { title: 'اختبار ٢', meta: 'الرياضة · ٨ أسئلة · ١٠ دقايق' },
];
const DONE = [
  { title: 'اختبار ١', meta: 'القانون · خلصته النهاردة', score: '8/10' },
  { title: 'اختبار ٢', meta: 'الإدارة · خلصته امبارح', score: '6/10' },
];

function ExamRow({ obj, title, meta, trailing, href, first }: {
  obj: string; title: string; meta: string; trailing: React.ReactNode; href: string; first?: boolean;
}) {
  return (
    <Link href={href} className="flex w-full items-center text-start"
      style={{ padding: first ? 'var(--sp-4) var(--card-pad) var(--sp-3)' : 'var(--sp-3) var(--card-pad)', gap: 'var(--sp-3)' }}>
      <Obj name={obj} size="var(--row-obj)" />
      <span className="min-w-0 flex-1">
        <span className="type-body block truncate" style={nameInk}>{title}</span>
        <span className="type-micro mt-1 block truncate" style={{ color: 'hsl(var(--muted-foreground))' }}>{meta}</span>
      </span>
      {trailing}
    </Link>
  );
}

export default async function Exams({ searchParams }: {
  searchParams: Promise<{ state?: string; inset?: string }>;
}) {
  const sp = (await searchParams) ?? {};
  const state = readState(sp.state);
  const inset = readInset(sp.inset);
  const full = state === 'full';

  return (
    <div data-palette="blue" className="sanad-page min-h-dvh" style={{ background: 'var(--ground)' }}>
      <Screen inset={inset}>
        <div className="ref-rise">
          <SanadHeader line={full ? `${ar(2)} اختبارات متاحة` : 'مفيش اختبارات لسه'} loading={state === 'loading'} error={state === 'error'} />
        </div>

        <div className="ref-rise ref-rise-2 flex items-baseline justify-between" style={{ marginTop: 'var(--sp-5)' }}>
          <h1 className="type-heading" style={{ color: '#FFFFFF' }}>الاختبارات</h1>
          <span className="type-micro" style={{ color: 'hsl(var(--muted-foreground))' }}>{full ? `${ar(2)} متاح` : '٠'}</span>
        </div>

        {state === 'error' ? (
          <div className="ref-rise ref-rise-3" style={{ marginTop: 'var(--sp-4)' }}>
            <Empty title="مش قادر أجيب الاختبارات" body="النت اتقطع قبل ما القايمة توصل. جرّب تاني." />
          </div>
        ) : !full ? (
          <div className="ref-rise ref-rise-3" style={{ marginTop: 'var(--sp-4)' }}>
            <Empty title="مفيش اختبارات متاحة" body="الاختبار بيفتح لما الإدارة تنشره، وهتلاقي إشعار ساعتها." />
          </div>
        ) : (
          <>
            <div className="ref-rise ref-rise-3" style={{ marginTop: 'var(--sp-5)' }}>
              <h2 className="type-heading" style={{ color: '#FFFFFF' }}>متاح دلوقتي</h2>
              <div style={{ marginTop: 'var(--sp-3)' }}>
                <ListCard>
                  {AVAILABLE.map((e, i) => (
                    <ExamRow key={e.title} obj="clipboard" title={e.title} meta={e.meta} href="/preview/exams/1" first={i === 0}
                      trailing={
                        <span className="type-caption shrink-0 rounded-[var(--r-pill)]"
                          style={{ padding: 'var(--sp-2) var(--sp-4)', background: 'hsl(var(--accent))', color: '#FFFFFF', fontWeight: 700 }}>
                          ابدأ
                        </span>
                      } />
                  ))}
                </ListCard>
              </div>
            </div>

            <div className="ref-rise ref-rise-4" style={{ marginTop: 'var(--section-gap)' }}>
              <h2 className="type-heading" style={{ color: '#FFFFFF' }}>خلصت</h2>
              <div style={{ marginTop: 'var(--sp-3)' }}>
                <ListCard>
                  {DONE.map((e, i) => (
                    <ExamRow key={e.title} obj="memo" title={e.title} meta={e.meta} href="/preview/exams/1/result" first={i === 0}
                      trailing={
                        <span className="flex shrink-0 items-center" style={{ gap: 'var(--sp-2)' }}>
                          <span className="sanad-fig type-body" style={{ color: '#FFFFFF' }}>{e.score}</span>
                          <ChevronLeft size={18} strokeWidth={2.2} style={{ color: 'hsl(var(--muted-foreground))' }} />
                        </span>
                      } />
                  ))}
                </ListCard>
              </div>
            </div>
          </>
        )}

        <SanadNav active="الاختبارات" />
      </Screen>
    </div>
  );
}
