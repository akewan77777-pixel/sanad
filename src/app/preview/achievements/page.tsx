import type { Metadata } from 'next';
import { Medal } from 'lucide-react';
import { SanadHeader } from '@/components/sanad-header';
import { SanadNav } from '@/components/sanad-nav';
import { Empty, ListCard, Row, Screen, ar, readInset, readState } from '@/components/sanad/ui';

export const metadata: Metadata = { title: 'الإنجازات', robots: { index: false } };

export default async function Achievements({ searchParams }: {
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
          <SanadHeader line={full ? `${ar(2)} شهادات` : 'مفيش شهادات لسه'} loading={state === 'loading'} error={state === 'error'} />
        </div>

        <div className="ref-rise ref-rise-2 flex items-baseline justify-between" style={{ marginTop: 'var(--sp-5)' }}>
          <h1 className="type-heading" style={{ color: '#FFFFFF' }}>الإنجازات</h1>
          <span className="type-micro" style={{ color: 'hsl(var(--muted-foreground))' }}>{full ? `${ar(2)} شهادات` : '٠'}</span>
        </div>

        <div className="ref-rise ref-rise-3 mt-[var(--sp-4)]"
          style={{ background: 'var(--card-fill)', borderRadius: 'var(--r-card)', padding: 'var(--sp-5)' }}>
          <div className="flex items-center" style={{ gap: 'var(--sp-4)' }}>
            <span className="grid shrink-0 place-items-center rounded-full"
              style={{ width: 'var(--disc)', height: 'var(--disc)', background: 'rgba(49,108,241,.16)', color: '#9DBAFF' }}>
              <Medal size={24} strokeWidth={2} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="flex items-baseline" style={{ gap: 'var(--sp-2)' }}>
                <span className="sanad-fig" style={{ fontSize: 'var(--fs-display)', color: '#FFFFFF', lineHeight: 1 }}>
                  {state === 'error' ? '—' : full ? '2' : '0'}
                </span>
                <span className="type-caption" style={{ color: 'hsl(var(--muted-foreground))' }}>شهادة</span>
              </p>
              <p className="type-micro mt-[var(--sp-2)]" style={{ color: 'hsl(var(--muted-foreground))' }}>
                الشهادة بتطلع لما تنجح في اختبار.
              </p>
            </div>
          </div>
        </div>

        <div className="ref-rise ref-rise-4" style={{ marginTop: 'var(--section-gap)' }}>
          <h2 className="type-heading" style={{ color: '#FFFFFF' }}>الشهادات</h2>
          <div style={{ marginTop: 'var(--sp-3)' }}>
            {state === 'error' ? (
              <Empty title="مش قادر أجيب الشهادات" body="الاتصال اتقطع. الشهادات اللي خدتها محفوظة على السيرفر." />
            ) : !full ? (
              <Empty title="مفيش شهادات لسه" body="أول اختبار تنجح فيه، شهادته بتظهر هنا وتنفع تشاركها." />
            ) : (
              <ListCard>
                {[
                  { title: 'شهادة المحاسبة', meta: 'اختبار ١ · ٨ من ١٠' },
                  { title: 'شهادة القانون', meta: 'اختبار ١ · ٧ من ١٠' },
                ].map((c, i) => (
                  <Row key={c.title} first={i === 0} title={c.title} meta={c.meta} href="/preview/achievements"
                    icon={<Medal size={18} strokeWidth={2} />} />
                ))}
              </ListCard>
            )}
          </div>
        </div>

        <SanadNav active="الرئيسية" />
      </Screen>
    </div>
  );
}
