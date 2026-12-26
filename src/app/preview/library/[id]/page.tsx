import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { Back, Screen, ar, readInset, readState } from '@/components/sanad/ui';

export const metadata: Metadata = { title: 'الملخص', robots: { index: false } };

/* the reader: a white sheet on the dark ground, and nothing else competing with it.
   The sheet here is a placeholder page, not a fake document: the real one is the
   uploaded PDF, rendered by the same viewer KEWEX already ships. */
const LINES = [100, 92, 97, 84, 100, 90, 74, 96, 88, 60];

export default async function Reader({ searchParams }: {
  searchParams: Promise<{ state?: string; inset?: string }>;
}) {
  const sp = (await searchParams) ?? {};
  const state = readState(sp.state);
  const inset = readInset(sp.inset);

  return (
    <div data-palette="blue" className="sanad-page min-h-dvh" style={{ background: 'var(--ground)' }}>
      <Screen inset={inset} bottom="none">
        <div style={{ paddingBottom: 'var(--sp-8)' }}>
          <div className="ref-rise flex items-center" style={{ gap: 'var(--sp-3)' }}>
            <div className="min-w-0 flex-1">
              <Back href="/preview/library" title="ملخص ١" sub="المحاسبة · ١٢ صفحة" />
            </div>
            <span className="grid shrink-0 place-items-center rounded-full" aria-label="تنزيل"
              style={{ width: 'var(--q)', height: 'var(--q)', background: 'var(--disc-grey)', color: '#FFFFFF' }}>
              <Download size={17} strokeWidth={2.2} />
            </span>
          </div>

          <div className="ref-rise ref-rise-2" style={{ marginTop: 'var(--sp-5)' }}>
            {state === 'error' ? (
              <div className="sanad-card sanad-card-dark flex flex-col items-start justify-center"
                style={{ height: 'var(--sheet-h)', padding: 'var(--card-pad)' }}>
                <p className="type-title" style={{ color: '#FFFFFF' }}>الملف مش راضي يفتح</p>
                <p className="type-caption mt-2" style={{ color: 'hsl(var(--muted-foreground))' }}>
                  الملف موجود، بس التحميل اتقطع. جرّب تفتحه تاني.
                </p>
                <Link href="/preview/library/1" className="type-caption mt-4 rounded-[var(--r-pill)]"
                  style={{ padding: 'var(--sp-3) var(--sp-5)', background: 'hsl(var(--accent))', color: '#FFFFFF', fontWeight: 700 }}>
                  جرّب تاني
                </Link>
              </div>
            ) : (
              <div style={{
                background: '#FFFFFF', borderRadius: 'var(--r-tile)', height: 'var(--sheet-h)',
                padding: 'var(--sp-6)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)',
              }}>
                <span style={{ width: '58%', height: 'var(--sp-3)', borderRadius: 'var(--sp-1)', background: '#B4B4B4' }} />
                <span style={{ height: 'var(--sp-2)', borderRadius: 'var(--sp-1)', background: '#CFCFCF', marginBottom: 'var(--sp-2)' }} />
                {state === 'loading'
                  ? Array.from({ length: 9 }).map((_, i) => (
                      <span key={i} className="skel" style={{ height: 'var(--sp-2)', width: `${LINES[i]}%` }} />
                    ))
                  : LINES.map((w, i) => (
                      <span key={i} style={{ height: 'var(--sp-2)', width: `${w}%`, borderRadius: 'var(--sp-1)', background: '#DCDCDC' }} />
                    ))}
              </div>
            )}
          </div>
        </div>
      </Screen>

      {/* the page bar: glass, the same material as the nav, so it belongs */}
      <div className="fixed bottom-0 left-1/2 w-full max-w-[430px] -translate-x-1/2">
        <div className="sanad-bar-flat" style={{ padding: 'var(--sp-3) var(--page-margin)' }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center" style={{ gap: 'var(--sp-2)' }}>
              <span className="grid place-items-center rounded-full" aria-label="الصفحة اللي قبل"
                style={{ width: 'var(--q)', height: 'var(--q)', background: 'rgba(255,255,255,.08)', color: 'rgba(255,255,255,.55)' }}>
                <ChevronRight size={18} strokeWidth={2.4} />
              </span>
              <span className="grid place-items-center rounded-full" aria-label="الصفحة اللي بعد"
                style={{ width: 'var(--q)', height: 'var(--q)', background: 'rgba(255,255,255,.14)', color: '#FFFFFF' }}>
                <ChevronLeft size={18} strokeWidth={2.4} />
              </span>
            </div>
            <span className="type-caption" style={{ color: 'hsl(var(--muted-foreground))' }}>
              صفحة <span className="sanad-fig" style={{ color: '#FFFFFF' }}>3</span> من <span className="sanad-fig">12</span>
            </span>
          </div>
          <div className="mt-[var(--sp-3)]" style={{ height: 'var(--hairline)', background: 'rgba(255,255,255,.12)' }} aria-hidden>
            <div style={{ width: '25%', height: 'var(--hairline)', background: 'hsl(var(--accent))' }} />
          </div>
        </div>
      </div>
    </div>
  );
}
