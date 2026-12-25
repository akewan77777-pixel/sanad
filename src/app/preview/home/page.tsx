import type { Metadata } from 'next';
import {
  Bell, BookOpen, CircleHelp, ClipboardList, House, Notebook, Play, RefreshCw, Settings, Search, SlidersHorizontal, WifiOff,
} from 'lucide-react';
import { Mark } from '@/components/seal';
import { Ref2Shell } from './ref2-shell';

export const metadata: Metadata = { title: 'الرئيسية', robots: { index: false } };

/* the real clock, Cairo, Arabic — the weekday is never typed */
const today = () =>
  new Intl.DateTimeFormat('ar-EG', {
    weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Cairo',
  }).format(new Date());

const SUBJECT = 'دراسات إدارية واقتصادية باستخدام الحاسب';
const NAV = [
  { label: 'الرئيسية', Icon: House, active: true },
  { label: 'المواد', Icon: BookOpen },
  { label: 'الاختبارات', Icon: ClipboardList, middle: true },
  { label: 'الإشعارات', Icon: Bell },
  { label: 'الإعدادات', Icon: Settings },
];

type State = 'empty' | 'loading' | 'error';

const Arrow = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" style={{ width: 'var(--icon-disc)', height: 'var(--icon-disc)' }}>
    <path d="M7 17 17 7" /><path d="M9 7h8v8" />
  </svg>
);

/* one card, four of them, identical geometry from tokens */
function StatCard({
  label, figure, icon, accent, loading,
}: { label: string; figure: string; icon: string; accent?: boolean; loading?: boolean }) {
  return (
    <div
      className={
        'flex flex-col justify-between rounded-[var(--r-card)] ' +
        (accent ? 'bg-primary text-primary-foreground' : 'bg-card')
      }
      style={{ height: 'var(--card-h)', padding: 'var(--card-pad-top) var(--card-pad) var(--card-pad)' }}
    >
      <div className="flex items-start justify-between">
        <img
          src={icon}
          alt=""
          draggable={false}
          className="select-none"
          style={{ width: 'var(--object)', height: 'var(--object)', marginTop: 'var(--sp-1)' }}
        />
        <span
          className={
            'grid place-items-center rounded-full ' +
            (accent ? 'bg-white text-primary' : 'bg-secondary text-foreground')
          }
          style={{ width: 'var(--disc)', height: 'var(--disc)' }}
        >
          <Arrow />
        </span>
      </div>
      <div>
        <p className={'type-body ' + (accent ? 'text-white/80' : 'text-muted-foreground')}>{label}</p>
        {loading ? (
          <span className="skel mt-1 block" style={{ height: 'var(--fs-display)', width: '55%' }} />
        ) : (
          <p className="type-display mt-0.5"><span className="sanad-fig">{figure}</span></p>
        )}
      </div>
    </div>
  );
}

export default async function Home({ searchParams }: { searchParams: Promise<{ state?: string }> }) {
  const { state: raw } = (await searchParams) ?? {};
  const state: State = raw === 'loading' || raw === 'error' ? raw : 'empty';
  const loading = state === 'loading';
  const error = state === 'error';

  const header = (
    <div className="flex items-center" style={{ height: 'var(--sp-8)', gap: 'var(--sp-3)' }}>
      <span
        className="grid shrink-0 place-items-center rounded-full bg-card text-[hsl(var(--brand))]"
        style={{ width: 'var(--avatar)', height: 'var(--avatar)' }}
        aria-label="سند"
      >
        <Mark size={19} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="type-micro truncate text-muted-foreground">{today()}</p>
        <p className="type-title mt-0.5 truncate">أهلاً، أحمد</p>
      </div>
      <div className="flex shrink-0 items-center" style={{ gap: 'var(--sp-2)' }}>
        {[{ label: 'مساعدة', Icon: CircleHelp }, { label: 'الإشعارات', Icon: Bell }].map(({ label, Icon }) => (
          <button
            key={label}
            type="button"
            aria-label={label}
            className="grid place-items-center rounded-full bg-card text-foreground"
            style={{ width: 'var(--disc)', height: 'var(--disc)' }}
          >
            <Icon size={19} strokeWidth={2.4} />
          </button>
        ))}
      </div>
    </div>
  );

  const search = (
    <div
      className="flex items-center rounded-[var(--r-pill)] bg-black"
      style={{ height: 'var(--search-h)', padding: '0 var(--sp-4)', gap: 'var(--sp-3)' }}
    >
      <Search size={20} strokeWidth={2.4} className="shrink-0 text-foreground" />
      <span className="type-caption flex-1 text-muted-foreground">ابحث…</span>
      <button type="button" aria-label="فلترة" className="shrink-0 text-foreground">
        <SlidersHorizontal size={19} strokeWidth={2.4} />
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
      className="flex flex-col items-start justify-between rounded-[var(--r-card)] bg-card"
      style={{ height: 'calc(var(--card-h) * 2 + var(--card-gap))', padding: 'var(--card-pad-top) var(--card-pad) var(--card-pad)' }}
    >
      <span className="grid place-items-center rounded-full bg-secondary text-foreground" style={{ width: 'var(--disc)', height: 'var(--disc)' }}>
        <WifiOff size={24} strokeWidth={2.2} />
      </span>
      <div>
        <p className="type-heading">مش قادر أحمّل السجل</p>
        <p className="type-body mt-2 max-w-[26ch] text-muted-foreground">
          الاتصال اتقطع قبل ما البيانات توصل. محتاج تتأكد من النت وتجرّب تاني.
        </p>
        <button
          type="button"
          className="type-caption mt-4 inline-flex items-center rounded-[var(--r-pill)] bg-primary font-black text-primary-foreground"
          style={{ padding: 'var(--sp-3) var(--sp-5)', gap: 'var(--sp-2)' }}
        >
          <RefreshCw size={16} strokeWidth={2.4} />
          جرّب تاني
        </button>
      </div>
    </div>
  );

  const status = (
    <section>
      <h2 className="type-heading">نظرة عامة</h2>
      <div className="mt-[var(--sp-3)] flex items-center rounded-[var(--r-tile)] bg-[#2C2C2D]" style={{ height: 'calc(var(--sp-8) + var(--sp-4))' }}>
        {[
          { label: 'مكتمل', count: '0', dot: 'bg-[#3FD16B]' },
          { label: 'قيد الدراسة', count: '0', dot: 'bg-[#F5B32A]' },
          { label: 'لم يبدأ', count: '1', dot: 'bg-[#F0484F]' },
        ].map(({ label, count, dot }, i) => (
          <div key={label} className="flex flex-1 items-center">
            {i > 0 && <span className="shrink-0 bg-white/15" style={{ width: 'var(--hairline)', height: 'var(--sp-7)' }} aria-hidden />}
            <div className="flex flex-1 flex-col items-center justify-center gap-1">
              <span className="flex items-center" style={{ gap: 'var(--sp-2)' }}>
                <span className={'rounded-full ' + dot} style={{ width: 'var(--sp-2)', height: 'var(--sp-2)' }} aria-hidden />
                <span className="type-caption text-white/70">{label}</span>
              </span>
              {loading ? (
                <span className="skel" style={{ width: 'var(--sp-6)', height: 'var(--fs-caption)' }} />
              ) : (
                <span className="type-caption sanad-fig font-black leading-none">{count}</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );

  const list = error ? (
    <section>
      <h2 className="type-heading">آخر المحاضرات</h2>
      <div className="mt-[var(--sp-3)] rounded-[var(--r-tile)] bg-card" style={{ padding: 'var(--card-pad)' }}>
        <p className="type-body text-muted-foreground">مفيش حاجة تتعرض دلوقتي.</p>
      </div>
    </section>
  ) : (
    <>
      <section>
        <div className="flex items-baseline justify-between">
          <h2 className="type-heading">آخر المحاضرات</h2>
          <a href="#" className="type-caption text-primary">الكل</a>
        </div>
        <div className="mt-[var(--sp-3)] rounded-[var(--r-tile)] bg-card" style={{ padding: 'var(--card-pad)' }}>
          {loading ? (
            <div className="space-y-[var(--sp-2)]">
              <span className="skel block" style={{ height: 'var(--fs-title)', width: '60%' }} />
              <span className="skel block" style={{ height: 'var(--fs-micro)', width: '80%' }} />
            </div>
          ) : (
            <>
              <p className="type-title">لسه مفيش محاضرات</p>
              <p className="type-caption mt-1.5 text-muted-foreground">أول ما تفتح محاضرة، هتلاقيها هنا.</p>
              <p className="type-micro mt-2.5 text-muted-foreground/60">سجل المحاضرات</p>
            </>
          )}
        </div>
      </section>

      <section style={{ marginTop: 'var(--section-gap)' }}>
        <div className="flex items-baseline justify-between">
          <h2 className="type-heading">المواد</h2>
          <a href="#" className="type-caption text-primary">الكل</a>
        </div>
        <a
          href="#"
          className="mt-[var(--sp-3)] flex items-center rounded-[var(--r-tile)] bg-card"
          style={{ padding: 'var(--card-pad)', gap: 'var(--sp-3)' }}
        >
          <img
            src="/icons/open_book.webp"
            alt=""
            draggable={false}
            className="shrink-0 select-none"
            style={{ width: 'var(--object)', height: 'var(--object)' }}
          />
          <span className="min-w-0 flex-1">
            {loading ? (
              <span className="skel block" style={{ height: 'var(--fs-title)', width: '70%' }} />
            ) : (
              <span className="type-title block">{SUBJECT}</span>
            )}
            <span className="type-caption mt-1 block text-muted-foreground">0 محاضرة · 0 اختبار</span>
          </span>
        </a>
      </section>
    </>
  );

  const nav = (
    <nav className="fixed bottom-0 left-1/2 w-full max-w-[430px] -translate-x-1/2">
      <div
        className="relative grid grid-cols-5 items-center rounded-t-[var(--r-bar)] border-t border-white/[0.06] bg-[#1F1F21] px-2"
        style={{ height: 'var(--nav-h)' }}
      >
        {NAV.map(({ label, Icon, active, middle }) => {
          if (middle) {
            return (
              <a key={label} href="#" className="flex flex-col items-center">
                <span
                  className="grid place-items-center rounded-full bg-primary text-primary-foreground"
                  style={{ width: 'calc(var(--disc) - 1px)', height: 'calc(var(--disc) - 1px)', marginTop: 'calc(var(--sp-8) * -1)' }}
                >
                  <Icon size={25} strokeWidth={1} fill="currentColor" />
                </span>
                <span className="type-micro mt-1.5 text-muted-foreground">{label}</span>
              </a>
            );
          }
          return (
            <a key={label} href="#" className="flex flex-col items-center" style={{ gap: 'var(--sp-2)' }}>
              <Icon
                size={22}
                strokeWidth={1}
                fill="currentColor"
                className={active ? 'text-primary' : 'text-muted-foreground'}
              />
              <span className={'type-micro ' + (active ? 'text-primary' : 'text-muted-foreground')}>{label}</span>
            </a>
          );
        })}
      </div>
    </nav>
  );

  return (
    <div data-palette="blue" className="sanad-page min-h-dvh">
      {error ? (
        <Ref2Shell
          header={header}
          search={search}
          rowOne={<div className="col-span-2">{errorPanel}</div>}
          rowTwo={null}
          status={status}
          list={list}
          nav={nav}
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
        />
      )}
    </div>
  );
}
