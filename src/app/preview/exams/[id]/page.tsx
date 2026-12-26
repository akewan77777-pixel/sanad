import type { Metadata } from 'next';
import { Clock, ListChecks, Target } from 'lucide-react';
import { SanadNav } from '@/components/sanad-nav';
import { Back, Btn, Obj, Screen, ar, readInset, readState } from '@/components/sanad/ui';

export const metadata: Metadata = { title: 'الاختبار', robots: { index: false } };

const RULES = [
  'الوقت بيبدأ أول ما تضغط ابدأ، ومش بيقف لو خرجت.',
  'تقدر ترجع للسؤال اللي قبله وتغيّر إجابتك.',
  'النتيجة بتظهر بعد التسليم على طول، والأخطاء بتتسجل في صفحة الأخطاء.',
];

export default async function ExamIntro({ searchParams }: {
  searchParams: Promise<{ state?: string; inset?: string }>;
}) {
  const sp = (await searchParams) ?? {};
  const state = readState(sp.state);
  const inset = readInset(sp.inset);

  return (
    <div data-palette="blue" className="sanad-page min-h-dvh" style={{ background: 'var(--ground)' }}>
      <Screen inset={inset}>
        <div className="ref-rise"><Back href="/preview/exams" title="اختبار ١" sub="المحاسبة" /></div>

        <div className="ref-rise ref-rise-2 flex items-center" style={{ marginTop: 'var(--sp-5)', gap: 'var(--sp-4)' }}>
          <Obj name="clipboard" size="calc(var(--object) * 1.2)" />
          <div className="min-w-0 flex-1">
            <h1 className="type-title" style={{ color: '#FFFFFF' }}>اختبار ١</h1>
            <p className="type-micro mt-1" style={{ color: 'hsl(var(--muted-foreground))' }}>المحاسبة · من بنك الأسئلة</p>
          </div>
        </div>

        <div className="ref-rise ref-rise-3 flex" style={{ marginTop: 'var(--sp-5)', background: 'var(--card-fill)', borderRadius: 'var(--r-tile)' }}>
          {[
            { Icon: ListChecks, label: 'سؤال', value: '10' },
            { Icon: Clock, label: 'دقيقة', value: '15' },
            { Icon: Target, label: 'للنجاح', value: '60%' },
          ].map(({ Icon, label, value }, i) => (
            <div key={label} className="flex flex-1 items-center">
              {i > 0 && <span aria-hidden style={{ width: 'var(--hairline)', height: 'var(--sp-7)', background: 'rgba(255,255,255,.10)' }} />}
              <div className="flex flex-1 flex-col items-center" style={{ paddingBlock: 'var(--sp-4)', gap: 'var(--sp-1)' }}>
                <Icon size={17} strokeWidth={2} style={{ color: 'hsl(var(--muted-foreground))' }} />
                <span className="sanad-fig" style={{ fontSize: 'var(--fs-figure)', color: '#FFFFFF', lineHeight: 1.1 }}>{value}</span>
                <span className="type-micro" style={{ color: 'hsl(var(--muted-foreground))' }}>{label}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="ref-rise ref-rise-4" style={{ marginTop: 'var(--section-gap)' }}>
          <h2 className="type-heading" style={{ color: '#FFFFFF' }}>قبل ما تبدأ</h2>
          <div style={{ marginTop: 'var(--sp-3)', background: 'var(--card-fill)', borderRadius: 'var(--r-tile)', padding: 'var(--sp-4)' }}>
            <ol className="space-y-[var(--sp-3)]">
              {RULES.map((r, i) => (
                <li key={r} className="flex items-start" style={{ gap: 'var(--sp-3)' }}>
                  <span className="sanad-fig grid shrink-0 place-items-center rounded-full"
                    style={{ width: 'var(--sp-6)', height: 'var(--sp-6)', background: 'rgba(49,108,241,.18)', color: '#9DBAFF', fontSize: 'var(--fs-micro)' }}>
                    {i + 1}
                  </span>
                  <span className="type-caption" style={{ color: 'rgba(255,255,255,.82)', lineHeight: 1.6 }}>{r}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="ref-rise ref-rise-5" style={{ marginTop: 'var(--sp-6)' }}>
          <Btn href="/preview/exams/1/run" full>ابدأ الاختبار</Btn>
          <p className="type-micro mt-3 text-center" style={{ color: 'rgba(255,255,255,.45)' }}>
            {state === 'error' ? 'مش قادر أجهّز الأسئلة دلوقتي. جرّب بعد شوية.' : `الأسئلة ${ar(10)}، والوقت ${ar(15)} دقيقة.`}
          </p>
        </div>

        <SanadNav active="الاختبارات" />
      </Screen>
    </div>
  );
}
