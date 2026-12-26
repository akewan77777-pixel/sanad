import type { Metadata } from 'next';
import { SanadHeader } from '@/components/sanad-header';
import { SanadNav } from '@/components/sanad-nav';
import { Empty, ListCard, Screen, ar, nameInk, readInset, readState } from '@/components/sanad/ui';

export const metadata: Metadata = { title: 'الإشعارات', robots: { index: false } };

const DAYS = [
  {
    label: 'اليوم',
    items: [
      { title: 'اختبار جديد', body: 'اختبار المحاسبة ١ اتفتح، ١٠ أسئلة و١٥ دقيقة.', time: 'من ساعة', unread: true },
      { title: 'ملخص جديد', body: 'ملخص ١ في الرياضة اتنشر.', time: 'من ٣ ساعات', unread: true },
    ],
  },
  {
    label: 'أمس',
    items: [
      { title: 'نتيجتك جاهزة', body: 'خلصت اختبار القانون بـ٨ من ١٠.', time: 'امبارح ٩:٤٠', unread: false },
    ],
  },
];

export default async function Notifications({ searchParams }: {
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
          <SanadHeader line={full ? `${ar(3)} إشعارات، واحد مقروء` : 'مفيش إشعارات لسه'} loading={state === 'loading'} error={state === 'error'} />
        </div>

        <div className="ref-rise ref-rise-2 flex items-baseline justify-between" style={{ marginTop: 'var(--sp-5)' }}>
          <h1 className="type-heading" style={{ color: '#FFFFFF' }}>الإشعارات</h1>
          {full && <span className="type-caption" style={{ color: 'hsl(var(--accent))' }}>اقرا الكل</span>}
        </div>

        <div className="ref-rise ref-rise-3" style={{ marginTop: 'var(--sp-4)' }}>
          {state === 'error' ? (
            <Empty title="مش قادر أجيب الإشعارات" body="النت اتقطع. الإشعارات اللي وصلك محفوظة على السيرفر." />
          ) : !full ? (
            <Empty title="مفيش إشعارات" body="أول ما ينزل ملخص أو يفتح اختبار، هتلاقي إشعار هنا." />
          ) : (
            DAYS.map((day, di) => (
              <div key={day.label} style={{ marginTop: di === 0 ? 0 : 'var(--section-gap)' }}>
                <p className="type-micro" style={{ color: 'hsl(var(--muted-foreground))' }}>{day.label}</p>
                <div style={{ marginTop: 'var(--sp-2)' }}>
                  <ListCard>
                    {day.items.map((it, i) => (
                      <div key={it.title} className="flex items-start"
                        style={{ padding: i === 0 ? 'var(--sp-4) var(--card-pad) var(--sp-3)' : 'var(--sp-3) var(--card-pad)', gap: 'var(--sp-3)' }}>
                        <span className="shrink-0 rounded-full" aria-hidden
                          style={{ width: 'var(--dot)', height: 'var(--dot)', marginTop: 'var(--sp-2)', background: it.unread ? 'hsl(var(--accent))' : 'transparent' }} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between" style={{ gap: 'var(--sp-3)' }}>
                            <p className="type-body truncate" style={nameInk}>{it.title}</p>
                            <span className="type-micro shrink-0" style={{ color: 'hsl(var(--muted-foreground))' }}>{it.time}</span>
                          </div>
                          <p className="type-caption mt-1" style={{ color: 'hsl(var(--muted-foreground))', lineHeight: 1.55 }}>{it.body}</p>
                        </div>
                      </div>
                    ))}
                  </ListCard>
                </div>
              </div>
            ))
          )}
        </div>

        <SanadNav active="الإشعارات" />
      </Screen>
    </div>
  );
}
