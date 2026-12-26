import Link from 'next/link';
import { BookOpen, Megaphone, ShieldCheck, Users } from 'lucide-react';
import { BRAND } from '@/lib/brand';

/** سند's own admin frame: three places, nothing else. */
const NAV = [
  { label: 'المواد', href: '/manage', Icon: BookOpen },
  { label: 'الطلاب', href: '/manage/students', Icon: Users },
  { label: 'إعلان', href: '/manage/announce', Icon: Megaphone },
  { label: 'الأدمن', href: '/manage/admins', Icon: ShieldCheck },
];

export function AdminShell({ active, variant, children }: { active: string; variant?: 'a' | 'b'; children: React.ReactNode }) {
  return (
    <div className="sx" data-variant={variant ?? 'b'}>
      <div className="sx-glow" aria-hidden />
      <div className="sx-wrap">
        <header className="sx-head">
          <span className="sx-brand">
            <b>{BRAND.name}</b>
            <span>الإدارة</span>
          </span>
          <Link href="/home" className="sx-btn quiet">التطبيق</Link>
        </header>
        {children}
        <div className="sx-spacer" />
      </div>
      <nav className="sx-nav" aria-label="الإدارة">
        {NAV.map(({ label, href, Icon }) => (
          <Link key={href} href={href} data-on={label === active ? '1' : '0'}>
            <Icon className="glyph" strokeWidth={1.6} />
            <span>{label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
