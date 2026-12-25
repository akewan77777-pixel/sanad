import type { Metadata } from 'next';
import {
  Bell, BookOpen, CircleHelp, ClipboardList, House, Notebook, Play, Search, Settings, SlidersHorizontal,
} from 'lucide-react';
import { Mark } from '@/components/seal';
import { Ref2Shell } from './ref2-shell';

export const metadata: Metadata = { title: 'الرئيسية', robots: { index: false } };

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

const Arrow = () => (
  <svg viewBox="0 0 24 24" className="size-[21px]" fill="none" stroke="currentColor" strokeWidth="2.6">
    <path d="M7 17 17 7" /><path d="M9 7h8v8" />
  </svg>
);

/* one card, four of them, all the same size: 170 x 177 css */
function StatCard({
  label, figure, icon, accent,
}: { label: string; figure: string; icon: string; accent?: boolean }) {
  return (
    <a
      href="#"
      className={
        'flex h-[177px] flex-col justify-between rounded-[26px] px-[11px] pb-[11px] pt-[14px] ' +
        (accent ? 'bg-primary text-primary-foreground' : 'bg-card')
      }
    >
      <div className="flex items-start justify-between">
        {/* the object sits straight on the card, no chip behind it */}
        <img src={icon} alt="" width={40} height={40} className="mt-[2px] size-[40px] select-none" draggable={false} />
        <span
          className={
            'grid size-[55px] place-items-center rounded-full ' +
            (accent ? 'bg-white text-primary' : 'bg-secondary text-foreground')
          }
        >
          <Arrow />
        </span>
      </div>
      <div className="pb-1">
        <p className={'text-[12.5px] ' + (accent ? 'text-white/80' : 'text-muted-foreground')}>{label}</p>
        <p className="mt-0.5 text-[38px] font-black leading-none tracking-[-0.02em]">
          <span className="sanad-fig">{figure}</span>
        </p>
      </div>
    </a>
  );
}

export default function Home() {
  const header = (
    <div className="flex h-[56px] items-center gap-3">
      <span className="grid size-[41px] shrink-0 place-items-center rounded-full bg-card text-[hsl(var(--brand))]" aria-label="سند">
        <Mark size={19} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[11px] leading-tight text-muted-foreground">{today()}</p>
        <p className="mt-1 truncate text-[15px] font-black leading-tight">أهلاً، أحمد</p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {[{ label: 'مساعدة', Icon: CircleHelp }, { label: 'الإشعارات', Icon: Bell }].map(({ label, Icon }) => (
          <button
            key={label}
            type="button"
            aria-label={label}
            className="grid size-[38px] place-items-center rounded-full bg-card text-foreground"
          >
            <Icon size={19} strokeWidth={2.4} />
          </button>
        ))}
      </div>
    </div>
  );

  const search = (
    <div className="flex h-[65px] items-center gap-3 rounded-full bg-black px-[18px]">
      <Search size={20} strokeWidth={2.4} className="shrink-0 text-foreground" />
      <span className="flex-1 text-[13px] text-muted-foreground">ابحث…</span>
      <button type="button" aria-label="فلترة" className="shrink-0 text-foreground">
        <SlidersHorizontal size={19} strokeWidth={2.4} />
      </button>
    </div>
  );

  const rowOne = (
    <>
      <StatCard label="المواد" figure="1" icon="/icons/books.webp" accent />
      <StatCard label="الاختبارات" figure="0" icon="/icons/clipboard.webp" />
    </>
  );

  const rowTwo = (
    <>
      <StatCard label="المحاضرات" figure="0" icon="/icons/play_button.webp" />
      <StatCard label="الملخصات" figure="0" icon="/icons/memo.webp" />
    </>
  );

  const status = (
    <section>
      <h2 className="text-[16px] font-black">نظرة عامة</h2>
      <div className="mt-3 flex h-[57px] items-center rounded-[19px] bg-[#2C2C2D]">
        {[
          { label: 'مكتمل', count: '0', dot: 'bg-[#3FD16B]' },
          { label: 'قيد الدراسة', count: '0', dot: 'bg-[#F5B32A]' },
          { label: 'لم يبدأ', count: '1', dot: 'bg-[#F0484F]' },
        ].map(({ label, count, dot }, i) => (
          <div key={label} className="flex flex-1 items-center">
            {i > 0 && <span className="h-[26px] w-px shrink-0 bg-white/12" aria-hidden />}
            <div className="flex flex-1 flex-col items-center justify-center gap-1">
              <span className="flex items-center gap-1.5">
                <span className={'size-[9px] rounded-full ' + dot} aria-hidden />
                <span className="text-[11px] text-white/70">{label}</span>
              </span>
              <span className="text-[14px] font-black leading-none">
                <span className="sanad-fig">{count}</span>
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );

  const list = (
    <>
      <section>
        <div className="flex items-baseline justify-between">
          <h2 className="text-[16px] font-black">آخر المحاضرات</h2>
          <a href="#" className="text-[12px] text-primary">الكل</a>
        </div>
        <div className="mt-3 rounded-[19px] bg-card px-[15px] py-[13px]">
          <p className="text-[13px] font-black">لسه مفيش محاضرات</p>
          <p className="mt-1.5 text-[11px] text-muted-foreground">أول ما تفتح محاضرة، هتلاقيها هنا.</p>
          <p className="mt-2.5 text-[10px] text-muted-foreground/60">سجل المحاضرات</p>
        </div>
      </section>

      <section className="mt-6">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[16px] font-black">المواد</h2>
          <a href="#" className="text-[12px] text-primary">الكل</a>
        </div>
        <a href="#" className="mt-3 flex items-center gap-3 rounded-[19px] bg-card px-[15px] py-[13px]">
          <img src="/icons/open_book.webp" alt="" width={40} height={40} className="size-[40px] shrink-0 select-none" draggable={false} />
          <span className="min-w-0 flex-1">
            <span className="block text-[13px] font-black leading-[1.6]">{SUBJECT}</span>
            <span className="mt-1 block text-[11px] text-muted-foreground">0 محاضرة · 0 اختبار</span>
          </span>
        </a>
      </section>
    </>
  );

  const nav = (
    <nav className="fixed bottom-0 left-1/2 w-full max-w-[430px] -translate-x-1/2">
      <div className="relative grid h-[93px] grid-cols-5 items-center rounded-t-[26px] border-t border-white/[0.06] bg-[#1F1F21] px-2">
        {NAV.map(({ label, Icon, active, middle }) => {
          if (middle) {
            return (
              <a key={label} href="#" className="flex flex-col items-center">
                <span className="-mt-[40px] grid size-[54px] place-items-center rounded-full bg-primary text-primary-foreground">
                  <Icon size={25} strokeWidth={2.5} />
                </span>
                <span className="mt-1.5 text-[9px] text-muted-foreground">{label}</span>
              </a>
            );
          }
          return (
            <a key={label} href="#" className="flex flex-col items-center gap-2">
              <Icon
                size={22}
                strokeWidth={active ? 2.8 : 2.4}
                className={active ? 'text-primary' : 'text-muted-foreground'}
              />
              <span className={'text-[9px] ' + (active ? 'text-primary' : 'text-muted-foreground')}>
                {label}
              </span>
            </a>
          );
        })}
      </div>
    </nav>
  );

  return (
    <div data-palette="blue" className="sanad-page min-h-dvh">
      <Ref2Shell
        header={header}
        search={search}
        rowOne={rowOne}
        rowTwo={rowTwo}
        status={status}
        list={list}
        nav={nav}
      />
    </div>
  );
}
