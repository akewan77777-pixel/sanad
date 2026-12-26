import Link from 'next/link';
import { AdminUnsavedGuard } from '../../components/admin/unsaved-guard';
import { ArrowLeft } from '../../components/icons/ArrowLeft';
import { requireAdmin } from '../../lib/session';
import { getAdminPerms } from '../../lib/admin-perms';
import { Lockup } from '../../components/brand';
import { SanadNav } from '../../components/sanad-nav';
import { NavProgress } from '../../components/nav-progress';
import { LogoutButton } from '../../components/logout-button';
import { ThemeToggle } from '../../components/theme-toggle';
import { Home } from '../../components/icons/Home';
import { SanadAdminNav } from '../../components/sanad/admin-nav';
import { OWNER_ONLY } from '../../lib/admin-nav-routes';
import '../sanad.css';

export const dynamic = 'force-dynamic';

/**
 * The admin shell: the same frame as the student app, not a second one.
 *
 * One sidebar on a wide screen, one capsule bar on a phone, the same accent,
 * the same radii, the same type. The routes and the permissions are exactly
 * what they were - this file only decides how the panel looks around them.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const perms = user.admin_scope === 'owner' ? null : await getAdminPerms(user.id, user.admin_scope);
  const canAttempts = perms ? perms.attempts : true;
  const canReports = perms ? perms.reports : true;

  return (
    <div data-palette="blue" className="sanad-page min-h-[100svh]" style={{ background: 'var(--ground)', color: 'hsl(var(--foreground))' }}>
      <AdminUnsavedGuard />

      <div className="mx-auto flex w-full max-w-[1600px] flex-col lg:flex-row">
        <aside
          className="lg:sticky lg:top-0 lg:h-[100svh] lg:w-[264px] lg:shrink-0 lg:overflow-y-auto lg:border-l"
          style={{ borderColor: 'rgba(255,255,255,.07)' }}
        >
          <div className="flex items-center justify-between px-4 py-4 lg:px-5 lg:py-6">
            <Link href="/admin" className="flex items-center gap-2">
              <Lockup size="sm" />
            </Link>
            <div className="flex items-center gap-1.5 lg:hidden">
              <ThemeToggle className="text-ivory/60" />
              <Link href="/home" aria-label="الرجوع للتطبيق" className="inline-flex h-9 w-9 items-center justify-center rounded-2xl" style={{ background: 'var(--card-fill)' }}>
                <Home className="h-4 w-4" strokeWidth={1.7} />
              </Link>
              <LogoutButton compact />
            </div>
          </div>

          <div className="hidden px-3 lg:block">
            <p className="type-micro mb-3 px-2" style={{ color: 'hsl(var(--accent))' }}>لوحة الإدارة</p>
            <SanadAdminNav scope={user.admin_scope} canAttempts={canAttempts} />
          </div>

          <div className="mt-6 hidden px-4 pb-6 lg:block">
            <Link
              href="/home"
              className="flex h-11 items-center justify-center gap-2 rounded-2xl"
              style={{ background: 'var(--card-fill)', border: '1px solid rgba(255,255,255,.08)', fontSize: 12.5, fontWeight: 700 }}
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={2} style={{ color: 'hsl(var(--accent))' }} />
              معاينة كطالب
            </Link>
            <div className="mt-4 flex items-center justify-between px-1">
              <div className="min-w-0">
                <p className="truncate" style={{ fontSize: 11.5, color: 'hsl(var(--foreground))' }}>{user.full_name}</p>
                <p className="num truncate" style={{ fontSize: 10, color: 'hsl(var(--muted-foreground))' }}>{user.phone}</p>
              </div>
              <div className="flex items-center gap-1">
                <ThemeToggle className="text-ivory/60" />
                <LogoutButton compact />
              </div>
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-4 pb-[calc(9rem+env(safe-area-inset-bottom))] pt-4 sm:px-6 lg:px-10 lg:pb-16 lg:pt-9">
          {children}
        </main>
      </div>

      <NavProgress />
      <div className="lg:hidden">
        <SanadNav area="admin" active="نظرة عامة" hide={user.admin_scope === 'owner' ? [] : OWNER_ONLY} />
      </div>
    </div>
  );
}
