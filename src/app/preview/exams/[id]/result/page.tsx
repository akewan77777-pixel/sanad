import type { Metadata } from 'next';
import { Check, X } from 'lucide-react';
import { SanadNav } from '@/components/sanad-nav';
import { Back, Btn, ListCard, Row, Screen, Strip, ar, readInset, readState } from '@/components/sanad/ui';

export const metadata: Metadata = { title: 'النتيجة', robots: { index: false } };

/* the result: the figure first, then the three counts, then the way back in */
export default async function Result({ searchParams }: {
  searchParams: Promise<{ state?: string; inset?: string }>;
}) {
  const sp = (await searchParams) ?? {};
  const state = readState(sp.state);
  const inset = readInset(sp.inset);
  const full = state === 'full';

  return (
    <div data-palette="blue" className="sanad-page min-h-dvh" style={{ background: 'var(--ground)' }}>
      <Screen inset={inset}>
        <div className="ref-rise"><Back href="/preview/exams" title="اختبار ١" sub="المحاسبة" /></div>

        <div className="ref-rise ref-rise-2 mt-[var(--sp-5)]"
          style={{ background: 'var(--card-fill)', borderRadius: 'var(--r-card)', padding: 'var(--sp-6) var(--sp-5)', textAlign: 'center' }}>
          <p className="type-micro" style={{ color: 'hsl(var(--muted-foreground))' }}>نتيجتك</p>
          <p className="mt-[var(--sp-2)] flex items-baseline justify-center" style={{ gap: 'var(--sp-2)' }}>
            <span className="sanad-fig" style={{ fontSize: 'calc(var(--fs-display) * 1.6)', color: '#FFFFFF', lineHeight: 1 }}>
              {state === 'error' ? '—' : full ? '8' : '0'}
            </span>
            <span className="type-body" style={{ color: 'hsl(var(--muted-foreground))' }}>
              من <span className="sanad-fig">10</span>
            </span>
          </p>
          <p className="mt-[var(--sp-3)] inline-flex items-center rounded-[var(--r-pill)] type-caption"
            style={{
              padding: 'var(--sp-1) var(--sp-4)', gap: 'var(--sp-2)',
              background: state === 'error' ? 'rgba(255,255,255,.08)' : full ? 'rgba(63,209,107,.14)' : 'rgba(255,255,255,.08)',
              color: state === 'error' ? 'hsl(var(--muted-foreground))' : full ? '#7BE39B' : 'hsl(var(--muted-foreground))',
              fontWeight: 700,
            }}>
            {state === 'error' ? 'مش قادر أحسبها' : full ? 'ناجح' : 'لسه ما خلصتش'}
          </p>
        </div>

        <div className="ref-rise ref-rise-3 mt-[var(--sp-4)]">
          <Strip items={[
            { label: 'صح', value: state === 'error' ? '—' : full ? '8' : '0', dot: '#3FD16B' },
            { label: 'غلط', value: state === 'error' ? '—' : full ? '2' : '0', dot: '#F0484F' },
            { label: 'متروك', value: state === 'error' ? '—' : '0', dot: '#8A8A8E' },
          ]} />
        </div>

        <div className="ref-rise ref-rise-4 mt-[var(--sp-4)] space-y-[var(--sp-2)]">
          <Btn href="/preview/mistakes" full>راجع الأخطاء</Btn>
          <Btn href="/preview/exams/1/result" tone="ghost" full>شارك النتيجة</Btn>
        </div>

        <div className="ref-rise ref-rise-5" style={{ marginTop: 'var(--section-gap)' }}>
          <h2 className="type-heading" style={{ color: '#FFFFFF' }}>الأسئلة</h2>
          <div style={{ marginTop: 'var(--sp-3)' }}>
            {!full ? (
              <div style={{ background: 'var(--card-fill)', borderRadius: 'var(--r-tile)', padding: 'var(--card-pad)' }}>
                <p className="type-caption" style={{ color: 'hsl(var(--muted-foreground))' }}>مفيش أسئلة تتعرض قبل ما تسلّم.</p>
              </div>
            ) : (
              <ListCard>
                {[
                  { n: 1, ok: true }, { n: 2, ok: false }, { n: 3, ok: true }, { n: 4, ok: true },
                ].map((q, i) => (
                  <Row key={q.n} first={i === 0} title={`سؤال ${ar(q.n)}`} meta={q.ok ? 'إجابة صح' : 'إجابة غلط · اتسجل في الأخطاء'}
                    trailing={
                      <span className="grid shrink-0 place-items-center rounded-full"
                        style={{ width: 'var(--sp-6)', height: 'var(--sp-6)', background: q.ok ? 'rgba(63,209,107,.16)' : 'rgba(240,72,79,.16)', color: q.ok ? '#7BE39B' : '#FF9A9D' }}>
                        {q.ok ? <Check size={14} strokeWidth={3} /> : <X size={14} strokeWidth={3} />}
                      </span>
                    } />
                ))}
              </ListCard>
            )}
          </div>
        </div>

        <SanadNav active="الاختبارات" />
      </Screen>
    </div>
  );
}
