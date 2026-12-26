import Link from 'next/link';
import { Bell, BookOpen, ClipboardList, House, LayoutGrid, Settings, ShieldCheck, Users } from 'lucide-react';

/* five items, evenly distributed, no raised button and no notch.
   Appearance lives in sanad.css (--nav-fill, --nav-blur, --nav-h).
   Right to left as it renders. The admin bar carries the same geometry and the
   same five slots, so the two halves of the app never feel like two apps. */
const STUDENT = [
  { label: 'الاختبارات', Icon: ClipboardList, href: '/preview/exams' },
  { label: 'المواد', Icon: BookOpen, href: '/preview/subjects' },
  { label: 'الرئيسية', Icon: House, href: '/preview/home' },
  { label: 'الإشعارات', Icon: Bell, href: '/preview/notifications' },
  { label: 'الإعدادات', Icon: Settings, href: '/preview/settings' },
];

const ADMIN = [
  { label: 'الطلاب', Icon: Users, href: '/preview/admin/students' },
  { label: 'المحتوى', Icon: LayoutGrid, href: '/preview/admin/content' },
  { label: 'الرئيسية', Icon: House, href: '/preview/admin' },
  { label: 'الأدمن', Icon: ShieldCheck, href: '/preview/admin/admins' },
  { label: 'الإعدادات', Icon: Settings, href: '/preview/settings' },
];

export function SanadNav({ active = 'الرئيسية', area = 'student' }: { active?: string; area?: 'student' | 'admin' }) {
  const NAV = area === 'admin' ? ADMIN : STUDENT;
  return (
    <nav className="fixed bottom-0 left-1/2 w-full max-w-[430px] -translate-x-1/2">
      <div className="relative" style={{ height: 'var(--nav-h)' }}>
        <div className="sanad-bar-flat absolute inset-x-[var(--sp-1)] bottom-0 top-0" aria-hidden />
        <div className="pointer-events-none absolute inset-x-0 flex justify-center" style={{ bottom: '6px' }} aria-hidden>
          <span className="sanad-home-bar" />
        </div>
        <div className="absolute inset-x-0 bottom-0 grid grid-cols-5 items-center" style={{ height: 'var(--nav-h)' }}>
          {NAV.map(({ label, Icon, href }) => {
            const on = label === active;
            const ink = on ? 'hsl(var(--accent))' : 'hsl(var(--muted-foreground))';
            return (
              <Link key={label} href={href} className="flex flex-col items-center" style={{ gap: 'var(--sp-1)' }}>
                <Icon size={30} strokeWidth={1.5} style={{ color: ink, transition: 'color 160ms ease' }} />
                <span className="type-nav" style={{ color: ink, transition: 'color 160ms ease' }}>{label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
