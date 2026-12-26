'use client';

import { BRAND } from '@/lib/brand';
import { AiProvider, AiTrigger } from './ai/assistant';
import { ServiceWorkerRegister } from './sw-register';
import { SoundBridge } from './sound-bridge';
import { CalcLauncher } from './calc/launcher';
import { StudyModeHost } from './study-mode';
import { ChristmasProvider, ChristmasToggle } from './christmas/christmas';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { m, AnimatePresence } from './motion-lite';
import { ClipboardCheck } from './icons/ClipboardCheck';
import { FileText } from './icons/FileText';
import { Home } from './icons/Home';
import { LayoutGrid } from './icons/LayoutGrid';
import { PlayCircle } from './icons/PlayCircle';
import { Settings } from './icons/Settings';
import { Target } from './icons/Target';
import { Medal } from './icons/Medal';
import { ShieldCheck } from './icons/ShieldCheck';
import { LogOut } from './icons/LogOut';
import { X } from './icons/X';
import { Mark } from './brand';
import { NavCapsule } from './nav-capsule';
import { NavProgress } from './nav-progress';
import { RoutePrefetch } from './route-prefetch';
import { ThemeToggle } from './theme-toggle';
import { PageTransition } from './page-transition';
import { cn } from '../lib/utils';
import { EIGHT } from '../lib/features';

export type ShellUser = { id: string; full_name: string; role: 'student' | 'admin'; phone: string | null; email?: string | null; avatarUrl?: string | null };

const nav = [
  { href: '/home', label: 'الرئيسية', icon: Home },
  { href: '/subjects', label: 'المواد', icon: LayoutGrid },
  { href: '/videos', label: 'المحاضرات', icon: PlayCircle },
  { href: '/library', label: 'الملخصات', icon: FileText },
  { href: '/exams', label: 'الاختبارات', icon: ClipboardCheck },
  { href: '/settings', label: 'الإعدادات', icon: Settings },
];
const mobileNav = nav.slice(0, 5);

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ user, aiEnabled = true, christmas = false, children }: { user: ShellUser; aiEnabled?: boolean; christmas?: boolean; children: React.ReactNode }) {
  const pathname = usePathname();
  const [more, setMore] = useState(false);
  const Trigger = aiEnabled
    ? AiTrigger
    : ({ children, className }: { children: React.ReactNode; className?: string }) => <span className={className}>{children}</span>;
  const initials = user.full_name.trim().charAt(0) || 'K';

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => null);
    window.location.href = '/';
  }

  return (
    <AiProvider enabled={aiEnabled}>
    <ChristmasProvider season={christmas}>
    <div className="min-h-[100svh] text-ivory">
      <div aria-hidden className="kx-field" />
      <div aria-hidden className="kx-tex" />
      <div className="relative z-10 mx-auto flex w-full max-w-[1640px] gap-6 px-0 lg:px-6">
        <aside className="sticky top-0 hidden h-[100svh] w-[248px] shrink-0 flex-col py-6 lg:flex">
          <div className="glass flex h-full flex-col rounded-[26px] p-4">
            <div className="px-1 pb-5 pt-1">
              <div className="flex items-center justify-between gap-2">
                <Trigger className="inline-flex"><span key={pathname} className="mark-pop inline-flex"><Mark size={30} breathe={false} /></span></Trigger>
                <span className="flex flex-1 items-center gap-2"><Mark size={22} breathe={false} /><span className="font-display text-[15px] font-black tracking-[-0.01em] text-ivory">{BRAND.name}</span></span>
                <span className="header-dot kx-icon flex h-9 w-9 items-center justify-center rounded-full">
                  <ChristmasToggle className="text-ivory/60" />
                </span>
                <span className="header-dot kx-icon flex h-9 w-9 items-center justify-center rounded-full">
                  <ThemeToggle className="h-full w-full justify-center px-0 py-0 text-ivory/60" />
                </span>
              </div>
            </div>
            <nav className="flex flex-1 flex-col gap-1">
              {nav.map((item) => {
                const active = isActive(pathname, item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] transition-all duration-300',
                      active ? 'nav-item-active kx-icon kx-icon-strong kx-ink' : 'text-ivory/55 hover:bg-tint/[0.05] hover:text-ivory',
                    )}
                  >
                    {active ? <m.span layoutId="nav-glow" className="absolute inset-y-2 right-0 w-[2px] rounded-full bg-lime shadow-[0_0_12px_2px_rgba(74,86,222,0.55)]" /> : null}
                    <Icon className={cn('h-[17px] w-[17px]', active ? 'text-lime-ink' : 'text-ivory/45 group-hover:text-ivory/75')} strokeWidth={1.7} />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            {user.role === 'admin' ? (
              <Link href="/admin" className="mb-3 flex items-center gap-2 rounded-xl border border-plum/40 bg-plum/10 px-3 py-2 text-[12px] text-ivory/85 transition-colors hover:bg-plum/20">
                <ShieldCheck className="h-4 w-4 text-plum-soft" strokeWidth={1.7} /> لوحة الإدارة
              </Link>
            ) : null}
            <div className="glass-soft rounded-xl p-2.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-lime text-[12px] font-bold text-obsidian">{initials}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] text-ivory">{user.full_name}</p>
                  <p className="num truncate text-[10px] text-ivory/45">{user.phone ?? user.email ?? ''}</p>
                </div>
                <button type="button" onClick={logout} aria-label="تسجيل الخروج" className="text-ivory/40 transition-colors hover:text-lime-ink">
                  <LogOut className="h-4 w-4" strokeWidth={1.7} />
                </button>
              </div>
            </div>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="kx-study-hide sticky top-0 z-30 flex items-center justify-between px-4 py-3 lg:hidden" style={{ background: 'linear-gradient(to bottom, rgb(var(--c-canvas)) 0%, rgb(var(--c-canvas)) 58%, rgba(8,8,13,0) 100%)' }}>
            <div className="flex w-full items-center justify-center gap-1.5">
              <Trigger className="inline-flex">
                <span className="header-dot kx-icon flex h-10 w-10 items-center justify-center rounded-full">
                  <span key={pathname} className="mark-pop inline-flex"><Mark size={26} breathe={false} /></span>
                </span>
              </Trigger>
              <span className="kx-theme-slot header-dot kx-icon flex h-10 w-10 items-center justify-center rounded-full">
                <ThemeToggle className="h-full w-full justify-center px-0 py-0 text-ivory/60" />
              </span>
              <span className="header-dot kx-icon flex h-10 w-10 items-center justify-center rounded-full">
                <ChristmasToggle className="text-ivory/60" />
              </span>
              <span className="glass-strong kx-glass kx-glass-strong flex h-11 items-center gap-1.5 rounded-full px-4">
                <Mark size={18} breathe={false} />
                <span className="font-display text-[14px] font-black tracking-[-0.01em] text-ivory">{BRAND.name}</span>
              </span>
              <Link
                href="/me"
                data-kx-slot="profile"
                aria-label="كارتك الخاص"
                className="header-dot kx-icon relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full transition-transform duration-200 active:scale-95"
              >
                {user.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  <Mark size={20} breathe={false} />
                )}
              </Link>
            </div>
          </header>
      <NavProgress />
      <RoutePrefetch routes={user.role === 'admin' ? [...mobileNav.map((i) => i.href), '/settings', '/admin'] : mobileNav.map((i) => i.href)} />
      <ServiceWorkerRegister />
      <SoundBridge />
      <CalcLauncher />
      <main className="px-4 pb-[calc(10.5rem+env(safe-area-inset-bottom))] pt-4 sm:px-6 lg:px-2 lg:pb-16 lg:pt-8">
        <PageTransition>{children}</PageTransition>
      </main>
        </div>
      </div>

      <div className="kx-study-hide">
      <NavCapsule
        className="lg:hidden"
        items={mobileNav}
        trailing={
          <button
            type="button"
            onClick={() => setMore(true)}
            aria-label="المزيد"
            className="kx-icon flex h-11 w-11 items-center justify-center rounded-full text-ivory/55 transition-colors hover:text-ivory"
          >
            <Settings className="h-[18px] w-[18px]" />
          </button>
        }
      />
      </div>

      {EIGHT ? <StudyModeHost /> : null}

      <AnimatePresence>
        {more ? (
          <m.div className="fixed inset-0 z-50 flex items-end bg-obsidian/70 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMore(false)}>
            <m.div className="glass-strong m-3 w-full rounded-[24px] p-5" initial={{ y: 40 }} animate={{ y: 0 }} exit={{ y: 40 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} onClick={(e: any) => e.stopPropagation()}>
              <div className="mb-3 flex items-center justify-between">
                <span className="text-[12px] text-ivory/50">المزيد</span>
                <button type="button" onClick={() => setMore(false)} aria-label="إغلاق"><X className="h-4 w-4 text-ivory/50" /></button>
              </div>
              <Link href="/settings" className="flex items-center gap-3 rounded-xl px-2 py-3 text-[14px] text-ivory/85" onClick={() => setMore(false)}>
                <Settings className="h-4 w-4 text-lime-ink" /> الإعدادات
              </Link>
              <Link href="/mistakes" className="flex items-center gap-3 rounded-xl px-2 py-3 text-[14px] text-ivory/85" onClick={() => setMore(false)}>
                <Target className="h-4 w-4 text-lime-ink" /> بنك الأخطاء
              </Link>
              <Link href="/achievements" className="flex items-center gap-3 rounded-xl px-2 py-3 text-[14px] text-ivory/85" onClick={() => setMore(false)}>
                <Medal className="h-4 w-4 text-lime-ink" /> إنجازاتي
              </Link>
              {user.role === 'admin' ? (
                <Link href="/admin" className="flex items-center gap-3 rounded-xl px-2 py-3 text-[14px] text-ivory/85" onClick={() => setMore(false)}>
                  <ShieldCheck className="h-4 w-4 text-plum-soft" /> لوحة الإدارة
                </Link>
              ) : null}
              <button type="button" onClick={logout} className="mt-2 flex w-full items-center gap-3 rounded-xl px-2 py-3 text-[14px] text-ivory/70">
                <LogOut className="h-4 w-4" /> تسجيل الخروج
              </button>
            </m.div>
          </m.div>
        ) : null}
      </AnimatePresence>
    </div>
    </ChristmasProvider>
    </AiProvider>
  );
}
