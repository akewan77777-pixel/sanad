import { Bell, BookOpen, ClipboardList, House, Settings } from 'lucide-react';

/* five items, evenly distributed, no raised button and no notch: this is the
   student's bar. Appearance lives in sanad.css (--nav-fill, --nav-blur, --nav-h).
   Right to left as it renders: الاختبارات، المواد، الرئيسية، الإشعارات، الإعدادات */
const NAV = [
  { label: 'الاختبارات', Icon: ClipboardList, href: '#' },
  { label: 'المواد', Icon: BookOpen, href: '/preview/subjects' },
  { label: 'الرئيسية', Icon: House, href: '/preview/home' },
  { label: 'الإشعارات', Icon: Bell, href: '#' },
  { label: 'الإعدادات', Icon: Settings, href: '#' },
];

export function SanadNav({ active = 'الرئيسية' }: { active?: string }) {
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
              <a key={label} href={href} className="flex flex-col items-center" style={{ gap: 'var(--sp-1)' }}>
                <Icon size={30} strokeWidth={1.5} style={{ color: ink, transition: 'color 160ms ease' }} />
                <span className="type-nav" style={{ color: ink, transition: 'color 160ms ease' }}>{label}</span>
              </a>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
