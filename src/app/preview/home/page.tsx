import type { Metadata } from 'next';
import {
  Bell, BookOpen, CircleHelp, House, Plus, RefreshCw, Search, Settings, SlidersHorizontal, WifiOff,
} from 'lucide-react';
import { Mark } from '@/components/seal';
import { Ref2Shell } from './ref2-shell';

export const metadata: Metadata = { title: 'الرئيسية', robots: { index: false } };

const SUBJECT = 'دراسات إدارية واقتصادية باستخدام الحاسب';

/* the one number the header line may state. The database is empty by his
   decision, so this is 0 today and the line says so instead of pretending. */
const LECTURES = 0;
const arDigits = (n: number) => new Intl.NumberFormat('ar-EG').format(n);
const lectureLine = (n: number) =>
  n === 0 ? 'مفيش محاضرات لسه'
  : n === 1 ? 'محاضرة واحدة متاحة'
  : n === 2 ? 'محاضرتين متاحتين'
  : n <= 10 ? `${arDigits(n)} محاضرات متاحة`
  : `${arDigits(n)} محاضرة متاحة`;

const NAV = [
  { label: 'الرئيسية', Icon: House, active: true },
  { label: 'المواد', Icon: BookOpen },
  { label: 'الإشعارات', Icon: Bell },
  { label: 'الإعدادات', Icon: Settings },
];

type State = 'empty' | 'loading' | 'error';

/* the arrow: one diagonal, and a right-angle corner at the tip. 2 css stroke. */
const Arrow = ({ ink }: { ink: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke={ink} strokeWidth="1.7" strokeLinecap="square"
    style={{ width: 'var(--arrow)', height: 'var(--arrow)' }}>
    <path d="M6.5 17.5 17.5 6.5" />
    <path d="M8 6.5h9.5V16" />
  </svg>
);

/* one card, four of them, identical geometry from tokens */
function StatCard({
  label, figure, icon, accent, loading,
}: { label: string; figure: string; icon: string; accent?: boolean; loading?: boolean }) {
  return (
    <div
      className={'sanad-card flex flex-col justify-between ' + (accent ? 'sanad-card-blue' : 'sanad-card-dark')}
      style={{ height: 'var(--card-h)', padding: 'var(--card-pad-top) var(--card-pad) var(--card-pad)' }}
    >
      <div className="flex items-start justify-between">
        <span
          className="sanad-object select-none"
          aria-hidden
          style={{
            width: 'var(--object)', height: 'var(--object)',
            marginTop: 'calc(var(--sp-1) * -1)',
            ['--obj' as string]: `url(${icon})`,
          }}
        />
        <span
          className="grid place-items-center rounded-full"
          style={{
            width: 'var(--disc)', height: 'var(--disc)',
            background: accent ? 'var(--disc-blue)' : 'var(--disc-dark)',
          }}
        >
          <Arrow ink={accent ? 'var(--disc-blue-ink)' : 'var(--disc-dark-ink)'} />
        </span>
      </div>
      <div>
        <p className="type-body" style={{ color: 'rgba(255,255,255,.86)' }}>{label}</p>
        {loading ? (
          <span className="skel mt-1 block" style={{ height: 'var(--fs-display)', width: '55%' }} />
        ) : (
          <p className="type-display mt-0.5" style={{ color: '#FFFFFF' }}>
            <span className="sanad-fig">{figure}</span>
          </p>
        )}
      </div>
    </div>
  );
}

export default async function Home({ searchParams }: { searchParams: Promise<{ state?: string; inset?: string }> }) {
  const { state: raw, inset: rawInset } = (await searchParams) ?? {};
  /* the reference frame carries the phone's 44 css status bar; our page has none,
     so ?inset=44 lines the two frames up for a like-for-like comparison */
  const inset = Math.max(0, Math.min(120, Number(rawInset) || 0));
  const state: State = raw === 'loading' || raw === 'error' ? raw : 'empty';
  const loading = state === 'loading';
  const error = state === 'error';

  /* identity at the leading edge, two lines, then the two actions at the far edge */
  const header = (
    <div className="flex items-center" style={{ height: 'var(--avatar)', gap: 'var(--sp-3)' }}>
      <span
        className="grid shrink-0 place-items-center rounded-full"
        style={{ width: 'var(--avatar)', height: 'var(--avatar)', background: '#232326', color: 'hsl(var(--accent))' }}
        aria-label="سند"
      >
        <Mark size={26} />
      </span>
      <div className="min-w-0 flex-1">
        {loading ? (
          <span className="skel" style={{ display: 'block', width: '58%', height: 'var(--fs-micro)' }} />
        ) : (
          <p className="type-micro truncate" style={{ color: 'var(--top-grey)' }}>
            {error ? 'مش عارف عدد المحاضرات دلوقتي' : lectureLine(LECTURES)}
          </p>
        )}
        <p className="type-title mt-0.5 truncate" style={{ color: '#FFFFFF' }}>أهلاً، أحمد</p>
      </div>
      <div className="flex shrink-0 items-center" style={{ gap: 'var(--gap-actions)' }}>
        <button
          type="button"
          aria-label="مساعدة"
          className="grid place-items-center rounded-full"
          style={{ width: 'var(--q)', height: 'var(--q)', background: '#D8D8D8', color: '#161616' }}
        >
          <CircleHelp size={13} strokeWidth={2.8} />
        </button>
        <button
          type="button"
          aria-label="الإشعارات"
          className="relative grid place-items-center"
          style={{ width: 'var(--bell)', height: 'var(--bell)', color: '#FFFFFF' }}
        >
          <Bell size={26} strokeWidth={2.1} />
          <span
            className="absolute rounded-full"
            style={{ width: 'var(--dot)', height: 'var(--dot)', background: 'hsl(var(--accent))', top: 0, right: 0 }}
            aria-hidden
          />
        </button>
      </div>
    </div>
  );

  const search = (
    <div
      className="flex items-center rounded-[var(--r-pill)]"
      style={{ height: 'var(--search-h)', background: '#000000', padding: '0 var(--sp-2) 0 var(--sp-5)' }}
    >
      <Search size={20} strokeWidth={2.2} className="shrink-0" style={{ color: 'var(--search-ink)' }} />
      <span className="type-body flex-1" style={{ color: 'var(--search-placeholder)', marginInlineStart: 'var(--sp-3)' }}>
        ابحث…
      </span>
      <button
        type="button"
        aria-label="فلترة"
        className="grid shrink-0 place-items-center rounded-full"
        style={{ width: 'var(--filter-disc)', height: 'var(--filter-disc)', background: '#1C1C1C', color: '#FFFFFF' }}
      >
        <SlidersHorizontal size={18} strokeWidth={2} />
      </button>
    </div>
  );

  const rowOne = error ? null : (
    <>
      <StatCard label="المواد" figure="1" icon="/icons/books.webp" accent loading={loading} />
      <StatCard label="الاختبارات" figure="0" icon="/icons/clipboard.webp" loading={loading} />
    </>
  );

  const rowTwo = error ? null : (
    <>
      <StatCard label="المحاضرات" figure="0" icon="/icons/play_button.webp" loading={loading} />
      <StatCard label="الملخصات" figure="0" icon="/icons/memo.webp" loading={loading} />
    </>
  );

  /* the error state replaces the figures with one honest panel */
  const errorPanel = (
    <div
      className="sanad-card sanad-card-dark flex flex-col items-start justify-between"
      style={{ height: 'calc(var(--card-h) * 2 + var(--card-gap))', padding: 'var(--card-pad-top) var(--card-pad) var(--card-pad)' }}
    >
      <span
        className="grid place-items-center rounded-full"
        style={{ width: 'var(--disc)', height: 'var(--disc)', background: 'var(--disc-dark)', color: '#FFFFFF' }}
      >
        <WifiOff size={24} strokeWidth={2.2} />
      </span>
      <div>
        <p className="type-heading" style={{ color: '#FFFFFF' }}>مش قادر أحمّل السجل</p>
        <p className="type-body mt-2 max-w-[26ch]" style={{ color: 'hsl(var(--muted-foreground))' }}>
          الاتصال اتقطع قبل ما البيانات توصل. محتاج تتأكد من النت وتجرّب تاني.
        </p>
        <button
          type="button"
          className="type-caption mt-4 inline-flex items-center rounded-[var(--r-pill)] font-bold"
          style={{ padding: 'var(--sp-3) var(--sp-5)', gap: 'var(--sp-2)', background: 'hsl(var(--accent))', color: '#FFFFFF' }}
        >
          <RefreshCw size={16} strokeWidth={2.4} />
          جرّب تاني
        </button>
      </div>
    </div>
  );

  const status = (
    <section>
      <h2 className="type-heading" style={{ color: '#FFFFFF' }}>نظرة عامة</h2>
      <div
        className="mt-[var(--sp-3)] flex items-center rounded-[var(--r-tile)]"
        style={{ height: 'var(--status-h)', background: '#2D2D2D' }}
      >
        {[
          { label: 'مكتمل', count: '0', dot: '#3FD16B' },
          { label: 'قيد الدراسة', count: '0', dot: '#F5B32A' },
          { label: 'لم يبدأ', count: '1', dot: '#F0484F' },
        ].map(({ label, count, dot }, i) => (
          <div key={label} className="flex flex-1 items-center">
            {i > 0 && <span className="shrink-0" style={{ width: 'var(--hairline)', height: 'var(--sp-7)', background: 'rgba(255,255,255,.15)' }} aria-hidden />}
            <div className="flex flex-1 flex-col items-center justify-center gap-1">
              <span className="flex items-center" style={{ gap: 'var(--sp-2)' }}>
                <span className="rounded-full" style={{ width: 'var(--sp-2)', height: 'var(--sp-2)', background: dot }} aria-hidden />
                <span className="type-caption" style={{ color: 'rgba(255,255,255,.72)' }}>{label}</span>
              </span>
              {loading ? (
                <span className="skel" style={{ width: 'var(--sp-6)', height: 'var(--fs-caption)' }} />
              ) : (
                <span className="sanad-fig font-bold leading-none" style={{ color: '#FFFFFF', fontSize: 'var(--fs-figure-sm)' }}>
                  {error ? '—' : count}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );

  const list = error ? (
    <section>
      <h2 className="type-heading" style={{ color: '#FFFFFF' }}>آخر المحاضرات</h2>
      <div className="mt-[var(--sp-3)] rounded-[var(--r-tile)]" style={{ background: '#212121', padding: 'var(--card-pad)' }}>
        <p className="type-body" style={{ color: 'hsl(var(--muted-foreground))' }}>مفيش حاجة تتعرض دلوقتي.</p>
      </div>
    </section>
  ) : (
    <>
      <section>
        <div className="flex items-baseline justify-between">
          <h2 className="type-heading" style={{ color: '#FFFFFF' }}>آخر المحاضرات</h2>
          <a href="#" className="type-caption" style={{ color: 'hsl(var(--accent))' }}>الكل</a>
        </div>
        <div className="mt-[var(--sp-3)] rounded-[var(--r-tile)]" style={{ background: '#212121', padding: 'var(--card-pad)' }}>
          {loading ? (
            <div className="space-y-[var(--sp-2)]">
              <span className="skel block" style={{ height: 'var(--fs-title)', width: '60%' }} />
              <span className="skel block" style={{ height: 'var(--fs-micro)', width: '80%' }} />
            </div>
          ) : (
            <>
              <p className="type-title" style={{ color: '#FFFFFF' }}>لسه مفيش محاضرات</p>
              <p className="type-caption mt-1.5" style={{ color: 'hsl(var(--muted-foreground))' }}>أول ما تفتح محاضرة، هتلاقيها هنا.</p>
              <p className="type-micro mt-2.5" style={{ color: 'rgba(255,255,255,.45)' }}>سجل المحاضرات</p>
            </>
          )}
        </div>
      </section>

      <section style={{ marginTop: 'var(--section-gap)' }}>
        <div className="flex items-baseline justify-between">
          <h2 className="type-heading" style={{ color: '#FFFFFF' }}>المواد</h2>
          <a href="#" className="type-caption" style={{ color: 'hsl(var(--accent))' }}>الكل</a>
        </div>
        <a
          href="#"
          className="mt-[var(--sp-3)] flex items-center rounded-[var(--r-tile)]"
          style={{ background: '#212121', padding: 'var(--card-pad)', gap: 'var(--sp-3)' }}
        >
          <span
            className="sanad-object shrink-0 select-none"
            aria-hidden
            style={{ width: 'var(--object)', height: 'var(--object)', ['--obj' as string]: 'url(/icons/open_book.webp)' }}
          />
          <span className="min-w-0 flex-1">
            {loading ? (
              <span className="skel block" style={{ height: 'var(--fs-title)', width: '70%' }} />
            ) : (
              <span className="type-title block" style={{ color: '#FFFFFF' }}>{SUBJECT}</span>
            )}
            <span className="type-caption mt-1 block" style={{ color: 'hsl(var(--muted-foreground))' }}>0 محاضرة · 0 اختبار</span>
          </span>
        </a>
      </section>
    </>
  );

  /* the bar: full width less 4, a bite out of its top edge, and the raised button
     sitting on that edge — 32 of its 64 above the bar, ringed in the ground colour */
  const nav = (
    <nav className="fixed bottom-0 left-1/2 w-full max-w-[430px] -translate-x-1/2">
      <div className="relative" style={{ height: 'var(--nav-h)' }}>
        <div className="sanad-bar absolute inset-x-[var(--sp-1)] bottom-0 top-0" aria-hidden />
        <div className="pointer-events-none absolute inset-x-0 flex justify-center" style={{ bottom: '6px' }} aria-hidden>
          <span className="sanad-home-bar" />
        </div>
        <div className="absolute inset-x-0 bottom-0 grid grid-cols-5 items-start" style={{ height: 'var(--nav-h)', paddingTop: '14px' }}>
          {NAV.slice(0, 2).map(({ label, Icon, active }) => (
            <a key={label} href="#" className="flex flex-col items-center" style={{ gap: 'var(--sp-1)' }}>
              <Icon size={30} strokeWidth={1.5} style={{ color: active ? 'hsl(var(--accent))' : 'hsl(var(--muted-foreground))' }} />
              <span className="type-nav" style={{ color: active ? 'hsl(var(--accent))' : 'hsl(var(--muted-foreground))' }}>{label}</span>
            </a>
          ))}
          <a href="#" className="flex justify-center" aria-label="الاختبارات">
            <span
              className="sanad-fab grid place-items-center rounded-full"
              style={{ width: 'var(--fab)', height: 'var(--fab)', marginTop: 'calc(var(--fab) / -2 - 10px)' }}
            >
              <span
                className="sanad-fab-inner grid place-items-center rounded-full"
                style={{ width: 'calc(var(--fab) * 0.68)', height: 'calc(var(--fab) * 0.68)' }}
              >
                <Plus size={20} strokeWidth={3} color="hsl(222 88% 52%)" />
              </span>
            </span>
          </a>
          {NAV.slice(2).map(({ label, Icon, active }) => (
            <a key={label} href="#" className="flex flex-col items-center" style={{ gap: 'var(--sp-1)' }}>
              <Icon size={30} strokeWidth={1.5} style={{ color: active ? 'hsl(var(--accent))' : 'hsl(var(--muted-foreground))' }} />
              <span className="type-nav" style={{ color: active ? 'hsl(var(--accent))' : 'hsl(var(--muted-foreground))' }}>{label}</span>
            </a>
          ))}
        </div>
      </div>
    </nav>
  );

  return (
    <div data-palette="blue" className="sanad-page min-h-dvh" style={{ background: 'var(--ground)' }}>
      {error ? (
        <Ref2Shell
          header={header}
          search={search}
          rowOne={<div className="col-span-2">{errorPanel}</div>}
          rowTwo={null}
          status={status}
          list={list}
          nav={nav}
          inset={inset}
        />
      ) : (
        <Ref2Shell
          header={header}
          search={search}
          rowOne={rowOne}
          rowTwo={rowTwo}
          status={status}
          list={list}
          nav={nav}
          inset={inset}
        />
      )}
    </div>
  );
}
