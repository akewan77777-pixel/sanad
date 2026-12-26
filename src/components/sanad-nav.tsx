import Link from 'next/link';
import { Bell, BookOpen, ClipboardList, House, LayoutGrid, Settings, ShieldCheck, Users } from 'lucide-react';

/* five items, evenly distributed, no raised button and no notch.
   Appearance lives in sanad.css (--nav-fill, --nav-blur, --nav-h).
   Right to left as it renders. The admin bar carries the same geometry and the
   same five slots, so the two halves of the app never feel like two apps. */
const STUDENT = [
  { label: 'الاختبارات', Icon: ClipboardList, href: '/exams' },
  { label: 'المواد', Icon: BookOpen, href: '/subjects' },
  { label: 'الرئيسية', Icon: House, href: '/home' },
  { label: 'الإشعارات', Icon: Bell, href: '/notifications' },
  { label: 'الإعدادات', Icon: Settings, href: '/settings' },
];

const ADMIN = [
  { label: 'الطلاب', Icon: Users, href: '/admin/students' },
  { label: 'المحتوى', Icon: LayoutGrid, href: '/admin/subjects' },
  { label: 'الرئيسية', Icon: House, href: '/admin' },
  { label: 'الأدمن', Icon: ShieldCheck, href: '/admin/admins' },
  { label: 'الإعدادات', Icon: Settings, href: '/admin/settings' },
];

export function SanadNav({ active = 'الرئيسية', area = 'student', hide = [] }: { active?: string; area?: 'student' | 'admin'; hide?: string[] }) {
  const NAV = (area === 'admin' ? ADMIN : STUDENT).filter((item) => !hide.includes(item.href));
  return (
    <>
      {/* The bar is fixed, so it takes no space in the flow: without this the last
          section of every screen sits behind it. The spacer is the bar's height
          plus the page's own bottom margin, so nothing scrolls under it. */}
      <div aria-hidden style={{ height: 'calc(var(--nav-h) + var(--sp-5))' }} />
      <nav className="fixed bottom-0 left-1/2 w-full max-w-[430px] -translate-x-1/2">
      <div className="relative" style={{ height: 'var(--nav-h)' }}>
        <div className="sanad-bar-flat absolute inset-x-[var(--sp-1)] bottom-0 top-0" aria-hidden />
        <div className="pointer-events-none absolute inset-x-0 flex justify-center" style={{ bottom: '6px' }} aria-hidden>
          <span className="sanad-home-bar" />
        </div>
        <div className="absolute inset-x-0 bottom-0 grid items-center"
          style={{ height: 'var(--nav-h)', gridTemplateColumns: `repeat(${NAV.length}, minmax(0, 1fr))` }}>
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
    </>
  );
}
