'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BarChart3 } from '../icons/BarChart3';
import { ClipboardCheck } from '../icons/ClipboardCheck';
import { GraduationCap } from '../icons/GraduationCap';
import { LayoutGrid } from '../icons/LayoutGrid';
import { Megaphone } from '../icons/Megaphone';
import { ScrollText } from '../icons/ScrollText';
import { TriangleAlert } from '../icons/TriangleAlert';
import { Settings } from '../icons/Settings';
import { ShieldCheck } from '../icons/ShieldCheck';
import { ListChecks } from '../icons/ListChecks';
import { LineChart } from '../icons/LineChart';

/**
 * The admin's own navigation, in the same frame as the rest of سند.
 *
 * Same groups and the same routes as before - this is the chrome, not a
 * reorganisation - but it speaks the system's type, spacing and accent so the
 * panel stops looking like a second app bolted onto the student one.
 */
const GROUPS: { label: string | null; items: { href: string; label: string; Icon: typeof BarChart3; exact?: boolean }[] }[] = [
  { label: null, items: [{ href: '/admin', label: 'نظرة عامة', Icon: BarChart3, exact: true }] },
  {
    label: 'المحتوى',
    items: [
      { href: '/admin/subjects', label: 'المواد والمناهج', Icon: LayoutGrid },
      { href: '/admin/exams', label: 'الاختبارات', Icon: ClipboardCheck },
      { href: '/admin/grading', label: 'التصحيح', Icon: ClipboardCheck },
      { href: '/admin/attempts', label: 'المحاولات', Icon: ListChecks },
    ],
  },
  {
    label: 'الناس',
    items: [
      { href: '/admin/students', label: 'الطلاب', Icon: GraduationCap },
      { href: '/admin/announcements', label: 'الإعلانات', Icon: Megaphone },
    ],
  },
  {
    label: 'الإدارة',
    items: [
      { href: '/admin/reports', label: 'التقارير', Icon: LineChart },
      { href: '/admin/admins', label: 'الأدمنز والصلاحيات', Icon: ShieldCheck },
      { href: '/admin/audit', label: 'سجل الإجراءات', Icon: ScrollText },
      { href: '/admin/errors', label: 'أخطاء المتصفح', Icon: TriangleAlert },
      { href: '/admin/settings', label: 'الإعدادات', Icon: Settings },
    ],
  },
];

export const OWNER_ONLY = ['/admin/students', '/admin/announcements', '/admin/reports', '/admin/admins', '/admin/audit', '/admin/settings'];

export function SanadAdminNav({ scope, canAttempts = true }: { scope: string | null; canAttempts?: boolean }) {
  const pathname = usePathname() || '/admin';
  const hidden = scope === 'owner' ? [] : [...OWNER_ONLY, ...(canAttempts ? [] : ['/admin/attempts'])];

  return (
    <nav className="flex flex-col gap-4">
      {GROUPS.map((group, gi) => {
        const items = group.items.filter((i) => !hidden.includes(i.href));
        if (!items.length) return null;
        return (
          <div key={group.label ?? gi}>
            {group.label ? (
              <p className="type-micro mb-2 px-2" style={{ color: 'hsl(var(--muted-foreground))', opacity: 0.7 }}>{group.label}</p>
            ) : null}
            <ul className="flex flex-col gap-1">
              {items.map(({ href, label, Icon, exact }) => {
                const on = exact ? pathname === href : pathname === href || pathname.startsWith(href + '/');
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      className="flex items-center gap-2.5 rounded-2xl px-3 py-2"
                      style={{
                        background: on ? 'var(--card-fill)' : 'transparent',
                        color: on ? '#fff' : 'hsl(var(--muted-foreground))',
                        border: `1px solid ${on ? 'rgba(255,255,255,.10)' : 'transparent'}`,
                        fontSize: 13,
                        fontWeight: on ? 800 : 600,
                      }}
                    >
                      <Icon className="h-4 w-4" strokeWidth={1.8} style={{ color: on ? 'hsl(var(--accent))' : undefined }} />
                      <span className="truncate">{label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}
