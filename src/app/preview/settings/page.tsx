import { BRAND } from '@/lib/brand';
import type { Metadata } from 'next';
import Link from 'next/link';
import {
  Bell, ChevronLeft, Fingerprint, Info, KeyRound, LogOut, MessageCircle, Moon, Phone, ShieldCheck, User, Volume2,
} from 'lucide-react';
import { Mark } from '@/components/seal';
import { SanadNav } from '@/components/sanad-nav';
import { ListCard, Screen, readInset, readState } from '@/components/sanad/ui';

export const metadata: Metadata = { title: 'الإعدادات', robots: { index: false } };

/* settings: the account first, then one group per thing he can change.
   Nothing here is a dead end: every row goes somewhere real in the app. */
type Item = { icon: React.ReactNode; label: string; value?: string; href?: string; danger?: boolean };

const GROUPS: { title: string; items: Item[] }[] = [
  {
    title: 'الحساب',
    items: [
      { icon: <User size={17} strokeWidth={2} />, label: 'الاسم', value: 'أحمد كيوان', href: '/preview/settings' },
      { icon: <Phone size={17} strokeWidth={2} />, label: 'رقم الموبايل', value: '+20 10 •••• 3665', href: '/preview/settings' },
      { icon: <KeyRound size={17} strokeWidth={2} />, label: 'كلمة المرور', value: 'آخر تغيير من ٣ أيام', href: '/preview/settings' },
    ],
  },
  {
    title: 'التطبيق',
    items: [
      { icon: <Moon size={17} strokeWidth={2} />, label: 'المظهر', value: 'داكن', href: '/preview/settings' },
      { icon: <Volume2 size={17} strokeWidth={2} />, label: 'الصوت والاهتزاز', value: 'مفتوح', href: '/preview/settings' },
      { icon: <Bell size={17} strokeWidth={2} />, label: 'الإشعارات', value: 'مفتوحة', href: '/preview/notifications' },
    ],
  },
  {
    title: 'الأمان',
    items: [
      { icon: <Fingerprint size={17} strokeWidth={2} />, label: 'الدخول بالبصمة', value: 'مفعّل', href: '/preview/settings' },
      { icon: <ShieldCheck size={17} strokeWidth={2} />, label: 'الأجهزة اللي داخلة', value: 'جهاز واحد', href: '/preview/settings' },
    ],
  },
  {
    title: 'المساعدة',
    items: [
      { icon: <MessageCircle size={17} strokeWidth={2} />, label: 'كلّم الإدارة', href: '/preview/settings' },
      { icon: <Info size={17} strokeWidth={2} />, label: `عن ${BRAND.name}`, value: 'نسخة ١', href: '/preview/settings' },
    ],
  },
];

function Row({ icon, label, value, href, danger, first }: Item & { first?: boolean }) {
  return (
    <Link href={href ?? '/preview/settings'} className="flex w-full items-center text-start"
      style={{ padding: first ? 'var(--sp-4) var(--card-pad) var(--sp-3)' : 'var(--sp-3) var(--card-pad)', gap: 'var(--sp-3)', minHeight: 'var(--row-h-sm)' }}>
      <span className="grid shrink-0 place-items-center rounded-[var(--r-tile)]"
        style={{ width: 'var(--row-obj)', height: 'var(--row-obj)', background: danger ? 'rgba(240,72,79,.12)' : '#2B2B2B', color: danger ? '#FF9A9D' : '#FFFFFF' }}>
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="type-body block truncate" style={{ color: danger ? '#FF9A9D' : '#FFFFFF', fontWeight: 700, fontFamily: "'SanadBold', 'SanadDisplay', system-ui, sans-serif" }}>{label}</span>
        {value && <span className="type-micro mt-1 block truncate" style={{ color: 'hsl(var(--muted-foreground))' }}>{value}</span>}
      </span>
      {!danger && <ChevronLeft size={18} strokeWidth={2.2} className="shrink-0" style={{ color: 'hsl(var(--muted-foreground))' }} />}
    </Link>
  );
}

export default async function Settings({ searchParams }: {
  searchParams: Promise<{ state?: string; inset?: string }>;
}) {
  const sp = (await searchParams) ?? {};
  const state = readState(sp.state);
  const inset = readInset(sp.inset);

  return (
    <div data-palette="blue" className="sanad-page min-h-dvh" style={{ background: 'var(--ground)' }}>
      <Screen inset={inset}>
        <div className="ref-rise flex items-baseline justify-between">
          <h1 className="type-heading" style={{ color: '#FFFFFF' }}>الإعدادات</h1>
        </div>

        <Link href="/preview/settings" className="ref-rise ref-rise-2 mt-[var(--sp-4)] flex items-center"
          style={{ background: 'var(--card-fill)', borderRadius: 'var(--r-card)', padding: 'var(--sp-4)', gap: 'var(--sp-4)' }}>
          <span className="grid shrink-0 place-items-center rounded-full"
            style={{ width: 'var(--avatar)', height: 'var(--avatar)', background: '#232326', color: 'hsl(var(--accent))' }}>
            <Mark size={26} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="type-title block truncate" style={{ color: '#FFFFFF' }}>أحمد كيوان</span>
            <span className="type-micro mt-1 block truncate" style={{ color: 'hsl(var(--muted-foreground))' }}>
              {state === 'error' ? 'مش قادر أجيب بيانات الحساب' : 'طالب · المحاسبة'}
            </span>
          </span>
          <ChevronLeft size={20} strokeWidth={2.2} className="shrink-0" style={{ color: 'hsl(var(--muted-foreground))' }} />
        </Link>

        {GROUPS.map((g, gi) => (
          <div key={g.title} className="ref-rise" style={{ marginTop: gi === 0 ? 'var(--section-gap)' : 'var(--sp-5)' }}>
            <p className="type-micro" style={{ color: 'hsl(var(--muted-foreground))' }}>{g.title}</p>
            <div style={{ marginTop: 'var(--sp-2)' }}>
              <ListCard>
                {g.items.map((it, i) => <Row key={it.label} {...it} first={i === 0} />)}
              </ListCard>
            </div>
          </div>
        ))}

        <div className="ref-rise" style={{ marginTop: 'var(--sp-5)' }}>
          <ListCard>
            <Row icon={<LogOut size={17} strokeWidth={2} />} label="تسجيل الخروج" href="/preview/signup" danger first />
          </ListCard>
        </div>

        <SanadNav active="الإعدادات" />
      </Screen>
    </div>
  );
}
