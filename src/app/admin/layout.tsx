import Link from 'next/link';
import { AdminUnsavedGuard } from '../../components/admin/unsaved-guard';
import { ArrowLeft } from '../../components/icons/ArrowLeft';
import { requireAdmin } from '../../lib/session';
import { getAdminPerms } from '../../lib/admin-perms';
import { Lockup } from '../../components/brand';
import { AdminCapsuleNav, AdminNav } from '../../components/admin-nav';
import { NavCapsule } from '../../components/nav-capsule';
import { NavProgress } from '../../components/nav-progress';
import { LogoutButton } from '../../components/logout-button';
import { ThemeToggle } from '../../components/theme-toggle';
import { Home } from '../../components/icons/Home';
export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const perms = user.admin_scope === 'owner' ? null : await getAdminPerms(user.id, user.admin_scope);
  const canAttempts = perms ? perms.attempts : true;
  const canReports = perms ? perms.reports : true;
  return (
    <div data-palette="blue" className="kx-admin sanad-page min-h-[100svh] text-ivory/90" style={{ background: 'var(--ground)' }}>
      <AdminUnsavedGuard />
      <div aria-hidden className="kx-field" />
      <div aria-hidden className="kx-tex" />
      <div className="relative z-10 mx-auto flex w-full max-w-[1680px] flex-col lg:flex-row">
        <aside className="px-4 py-4 lg:sticky lg:top-0 lg:h-[100svh] lg:w-[248px] lg:shrink-0 lg:border-b-0 lg:border-l lg:px-4 lg:py-7">
          <div className="flex items-center justify-between lg:block">
            <div className="lg:px-1">
              <Lockup size="sm" />
              <p className="mt-2 text-[9.5px] tracking-[0.2em] text-lime-ink/70">الإدارة</p>
            </div>
            <div className="flex items-center gap-2 lg:hidden">
              <ThemeToggle className="text-ivory/60" />
              <Link href="/home" aria-label="الرجوع للصفحة الرئيسية" className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-tint/[0.06] text-ivory/60 transition-colors hover:bg-tint/[0.1] hover:text-ivory">
                <Home className="h-4 w-4" strokeWidth={1.7} />
              </Link>
              <LogoutButton compact />
            </div>
          </div>

          <div className="mt-4 hidden lg:mt-8 lg:block">
            <AdminNav scope={user.admin_scope} canAttempts={canAttempts} canReports={canReports} />
          </div>

          <div className="mt-8 hidden pt-4 lg:block">
            {/* معاينة كطالب: زرار واضح بدل اللينك المنقّط اللي كان بيتلخبط مع أيقونة الرئيسية */}
            <Link
              href="/home"
              className="flex h-11 items-center justify-center gap-2 rounded-full border border-lavender/35 bg-lavender/12 px-4 text-[12.5px] font-bold text-ivory transition-colors hover:border-lavender/60 hover:bg-lavender/20"
            >
              <ArrowLeft className="h-4 w-4 text-lavender" strokeWidth={2} />
              معاينة كطالب
            </Link>
            <div className="mt-3 flex items-center justify-between px-1">
              <div className="min-w-0">
                <p className="truncate text-[11.5px] text-ivory/80">{user.full_name}</p>
                <p className="num truncate text-[10px] text-ivory/40">{user.phone}</p>
              </div>
              <div className="flex items-center gap-1">
                <ThemeToggle className="text-ivory/60" />
                <LogoutButton compact />
              </div>
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-4 pb-[calc(13rem+env(safe-area-inset-bottom))] pt-6 sm:px-6 lg:px-10 lg:pt-9">{children}</main>
      </div>

      <NavProgress />
      <AdminCapsuleNav scope={user.admin_scope} canAttempts={canAttempts} canReports={canReports} className="lg:hidden" />
    </div>
  );
}
