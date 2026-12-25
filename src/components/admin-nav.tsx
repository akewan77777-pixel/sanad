'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BarChart3 } from './icons/BarChart3';
import { ClipboardCheck } from './icons/ClipboardCheck';
import { GraduationCap } from './icons/GraduationCap';
import { LayoutGrid } from './icons/LayoutGrid';
import { Megaphone } from './icons/Megaphone';
import { ScrollText } from './icons/ScrollText';
import { TriangleAlert } from './icons/TriangleAlert';
import { Settings } from './icons/Settings';
import { ShieldCheck } from './icons/ShieldCheck';
import { ListChecks } from './icons/ListChecks';
import { LineChart } from './icons/LineChart';
import { cn } from '../lib/utils';
import { NavCapsule } from './nav-capsule';

export type AdminNavItem = { href: string; label: string; icon: typeof BarChart3; exact?: boolean };

/** Five groups, so a screen is always one click from its section. */
export const adminNavGroups: { label: string | null; items: AdminNavItem[] }[] = [
  { label: null, items: [{ href: '/admin', label: 'نظرة عامة', icon: BarChart3, exact: true }] },
  {
    label: 'المحتوى',
    items: [
      { href: '/admin/subjects', label: 'المواد والمناهج', icon: LayoutGrid },
      { href: '/admin/exams', label: 'الاختبارات', icon: ClipboardCheck },
      { href: '/admin/grading', label: 'التصحيح', icon: ClipboardCheck },
      { href: '/admin/attempts', label: 'المحاولات', icon: ListChecks },
    ],
  },
  {
    label: 'الناس',
    items: [
      { href: '/admin/students', label: 'الطلاب', icon: GraduationCap },
      { href: '/admin/announcements', label: 'الإعلانات', icon: Megaphone },
    ],
  },
  {
    label: 'الإدارة',
    items: [
      { href: '/admin/reports', label: 'التقارير', icon: LineChart },
      { href: '/admin/admins', label: 'الأدمنز والصلاحيات', icon: ShieldCheck },
      { href: '/admin/audit', label: 'سجل الإجراءات', icon: ScrollText },
      { href: '/admin/errors', label: 'أخطاء المتصفح', icon: TriangleAlert },
      { href: '/admin/settings', label: 'الإعدادات', icon: Settings },
    ],
  },
];

const ownerOnly = ['/admin/students', '/admin/announcements', '/admin/reports', '/admin/admins', '/admin/audit', '/admin/settings'];

/** The owner sees the whole panel; a limited admin only gets the content pages. */
/** A limited admin without the attempts permission never sees the attempts link. */
function hiddenFor(scope: string | null | undefined, canAttempts?: boolean, canReports?: boolean) {
  // الأدمن الأعلى بيشوف كل حاجة — ownerOnly دي قايمة الصفحات اللي تتخفي عن الأدمن المحدود.
  if (scope === 'owner') return [];
  const hidden = [...ownerOnly];
  if (!canAttempts) hidden.push('/admin/attempts');
  if (!canReports) hidden.push('/admin/audit');
  return hidden;
}

export function navItemsFor(scope: string | null | undefined, canAttempts?: boolean, canReports?: boolean): AdminNavItem[] {
  const hidden = hiddenFor(scope, canAttempts, canReports);
  return adminNavGroups.flatMap((g) => g.items).filter((i) => !hidden.includes(i.href));
}

function groupsFor(scope: string | null | undefined, canAttempts?: boolean, canReports?: boolean) {
  const hidden = hiddenFor(scope, canAttempts, canReports);
  return adminNavGroups
    .map((g) => ({ label: g.label, items: g.items.filter((i) => !hidden.includes(i.href)) }))
    .filter((g) => g.items.length > 0);
}

function isActive(pathname: string, item: AdminNavItem) {
  return item.href === '/admin' ? pathname === '/admin' : pathname.startsWith(item.href);
}

export function AdminNav({ scope, canAttempts, canReports }: { scope?: string | null; canAttempts?: boolean; canReports?: boolean }) {
  const pathname = usePathname();
  const groups = groupsFor(scope, canAttempts, canReports);
  return (
    <nav className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto lg:mx-0 lg:block lg:space-y-3 lg:overflow-visible">
      {groups.map((group, gi) => (
        <div key={group.label ?? `g${gi}`} className="flex shrink-0 gap-1 lg:block lg:space-y-0.5">
          {group.label ? (
            <p className="hidden px-3 pb-1 text-[9.5px] tracking-[0.18em] text-ivory/30 lg:block">{group.label}</p>
          ) : null}
          {group.items.map((item) => {
            const active = isActive(pathname, item);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex shrink-0 items-center gap-2.5 rounded-2xl px-3 py-2 text-[12.5px] transition-colors',
                  active ? 'bg-tint/[0.08] text-ivory' : 'text-ivory/55 hover:bg-tint/[0.04] hover:text-ivory/85',
                )}
              >
                <Icon className={cn('h-4 w-4', active ? 'text-lime-ink' : 'text-ivory/40')} />
                {item.label}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

/** The mobile capsule, filtered the same way. */
export function AdminCapsuleNav({ scope, canAttempts, canReports, className }: { scope?: string | null; canAttempts?: boolean; canReports?: boolean; className?: string }) {
  return <NavCapsule className={className} items={navItemsFor(scope, canAttempts, canReports)} dense />;
}
