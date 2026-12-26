import type { Metadata } from 'next';
import Link from 'next/link';
import { X } from 'lucide-react';
import { Screen, ar, readInset, readState } from '@/components/sanad/ui';

export const metadata: Metadata = { title: 'الاختبار جاري', robots: { index: false } };

/* the runner: one question at a time, the clock always visible, nothing else on
   screen. The question text here is a placeholder — the real one comes from the
   admin's question bank and keeps exactly this measure and wrap. */
const LETTERS = ['أ', 'ب', 'ج', 'د'];

export default async function Runner({ searchParams }: {
  searchParams: Promise<{ state?: string; pick?: string; inset?: string }>;
}) {
  const sp = (await searchParams) ?? {};
  const state = readState(sp.state);
  const inset = readInset(sp.inset);
  const pick = Number(sp.pick ?? '2');
  const answered = state === 'full' ? pick : 0;

  return (
    <div data-palette="blue" className="sanad-page min-h-dvh" style={{ background: 'var(--ground)' }}>
      <Screen inset={inset} bottom="none">
        <div className="ref-rise flex items-center justify-between">
          <Link href="/preview/exams" aria-label="اقفل الاختبار"
            className="grid place-items-center rounded-full"
            style={{ width: 'var(--q)', height: 'var(--q)', background: 'var(--disc-grey)', color: '#FFFFFF' }}>
            <X size={17} strokeWidth={2.6} />
          </Link>
          <span className="type-caption" style={{ color: 'hsl(var(--muted-foreground))' }}>
            سؤال <span className="sanad-fig" style={{ color: '#FFFFFF' }}>3</span> من <span className="sanad-fig">10</span>
          </span>
          <span className="type-caption flex items-center rounded-[var(--r-pill)]"
            style={{ height: 'var(--q)', paddingInline: 'var(--sp-3)', gap: 'var(--sp-2)', background: 'rgba(49,108,241,.16)', color: '#C9D8FF', fontWeight: 700 }}>
            <span className="sanad-fig" style={{ fontSize: 'var(--fs-caption)' }}>14:59</span>
          </span>
        </div>

        <div className="ref-rise ref-rise-2 mt-[var(--sp-4)]" style={{ height: 'var(--hairline)', background: 'rgba(255,255,255,.10)' }} aria-hidden>
          <div style={{ width: '30%', height: 'var(--hairline)', background: 'hsl(var(--accent))' }} />
        </div>

        <div className="ref-rise ref-rise-3 mt-[var(--sp-5)]"
          style={{ background: 'var(--card-fill)', borderRadius: 'var(--r-tile)', padding: 'var(--sp-5)' }}>
          <p className="type-micro" style={{ color: 'hsl(var(--muted-foreground))' }}>المحاسبة · سؤال ٣</p>
          <p className="type-title mt-[var(--sp-3)]" style={{ color: '#FFFFFF', lineHeight: 1.6 }}>
            نص السؤال بيظهر هنا بالظبط زي ما الإدارة كتبته في بنك الأسئلة، بالطول ده.
          </p>
        </div>

        <div className="ref-rise ref-rise-4 space-y-[var(--sp-2)]" style={{ marginTop: 'var(--sp-4)' }}>
          {LETTERS.map((l, i) => {
            const on = i + 1 === answered;
            return (
              <Link key={l} href={`/preview/exams/1/run?state=full&pick=${i + 1}`}
                className="flex w-full items-center text-start"
                style={{
                  padding: 'var(--sp-3) var(--sp-4)',
                  gap: 'var(--sp-3)',
                  minHeight: 'var(--row-h-sm)',
                  background: on ? 'rgba(49,108,241,.16)' : 'rgba(255,255,255,.05)',
                  border: `1px solid ${on ? 'hsl(var(--accent))' : 'rgba(255,255,255,.08)'}`,
                  borderRadius: 'var(--r-tile)',
                }}>
                <span className="grid shrink-0 place-items-center rounded-full"
                  style={{ width: 'var(--sp-7)', height: 'var(--sp-7)', background: on ? 'hsl(var(--accent))' : 'rgba(255,255,255,.08)', color: '#FFFFFF' }}>
                  <span style={{ fontSize: 'var(--fs-caption)', fontFamily: "'SanadBold', 'SanadDisplay', system-ui, sans-serif" }}>{l}</span>
                </span>
                <span className="type-body" style={{ color: on ? '#FFFFFF' : 'rgba(255,255,255,.78)' }}>
                  {state === 'error' ? 'الاختيار مش راضي يتحفظ' : `الاختيار ${LETTERS[i]}`}
                </span>
              </Link>
            );
          })}
        </div>

        <div className="ref-rise ref-rise-5 flex items-center" style={{ marginTop: 'var(--sp-6)', gap: 'var(--sp-3)' }}>
          <Link href="/preview/exams/1/run?state=full&pick=2" className="type-caption flex items-center justify-center rounded-[var(--r-pill)]"
            style={{ height: 'var(--btn-h)', paddingInline: 'var(--sp-6)', border: '1px solid rgba(255,255,255,.16)', color: '#FFFFFF', fontWeight: 700 }}>
            السابق
          </Link>
          <Link href="/preview/exams/1/run?state=full&pick=3" className="type-title flex flex-1 items-center justify-center rounded-[var(--r-pill)]"
            style={{ height: 'var(--btn-h)', background: 'hsl(var(--accent))', color: '#FFFFFF' }}>
            التالي
          </Link>
        </div>

        <Link href="/preview/exams/1/result" className="type-caption mt-[var(--sp-4)] block text-center"
          style={{ color: 'rgba(255,255,255,.55)' }}>
          سلّم الاختبار
        </Link>
        <p className="type-micro mt-[var(--sp-6)] text-center" style={{ color: 'rgba(255,255,255,.32)' }}>
          {state === 'error' ? 'الإجابات محفوظة على الجهاز، وهنحاول نرفعها تاني.' : `جاوبت ${ar(2)} من ${ar(10)}`}
        </p>
      </Screen>
    </div>
  );
}
