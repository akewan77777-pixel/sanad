import { BRAND } from '@/lib/brand';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronLeft, ShieldCheck } from 'lucide-react';
import { Mark } from '@/components/seal';
import { SanadNav } from '@/components/sanad-nav';
import { ListCard, Obj, Row, Screen, ar, readInset, readState } from '@/components/sanad/ui';
import { PERM_LABELS } from '@/lib/admin-perms-shared';

export const metadata: Metadata = { title: 'لوحة الإدارة', robots: { index: false } };

/* the admin dashboard. Two roles see the same page: the owner sees every block,
   a limited admin sees only what he was granted, and the page says so in words
   instead of quietly hiding things. */
function Chip({ children, tone = 'plain' }: { children: React.ReactNode; tone?: 'plain' | 'blue' | 'lock' }) {
  return (
    <span className="type-micro rounded-[var(--r-pill)]"
      style={{
        padding: 'var(--sp-1) var(--sp-3)',
        background: tone === 'blue' ? 'rgba(49,108,241,.18)' : tone === 'lock' ? 'rgba(255,255,255,.06)' : 'rgba(255,255,255,.06)',
        border: `1px solid ${tone === 'blue' ? 'rgba(49,108,241,.5)' : 'rgba(255,255,255,.10)'}`,
        color: tone === 'blue' ? '#C9D8FF' : 'hsl(var(--muted-foreground))',
      }}>
      {children}
    </span>
  );
}

function StatCard({ label, figure, icon, accent, href }: { label: string; figure: string; icon: string; accent?: boolean; href: string }) {
  return (
    <Link href={href} className={'sanad-card flex flex-col justify-between ' + (accent ? 'sanad-card-blue' : 'sanad-card-dark')}
      style={{ height: 'var(--card-h)', padding: 'var(--card-pad-top) var(--card-pad) var(--card-pad)' }}>
      <Obj name={icon} />
      <div>
        <p className="type-body" style={{ color: 'rgba(255,255,255,.86)' }}>{label}</p>
        <p className="type-display mt-0.5" style={{ color: '#FFFFFF' }}><span className="sanad-fig">{figure}</span></p>
      </div>
    </Link>
  );
}

export default async function AdminHome({ searchParams }: {
  searchParams: Promise<{ state?: string; role?: string; inset?: string }>;
}) {
  const sp = (await searchParams) ?? {};
  const state = readState(sp.state);
  const inset = readInset(sp.inset);
  const limited = sp.role === 'limited';
  const full = state === 'full';

  return (
    <div data-palette="blue" className="sanad-page min-h-dvh" style={{ background: 'var(--ground)' }}>
      <Screen inset={inset}>
        <div className="ref-rise flex items-center" style={{ height: 'var(--avatar)', gap: 'var(--sp-3)' }}>
          <span className="grid shrink-0 place-items-center rounded-full"
            style={{ width: 'var(--avatar)', height: 'var(--avatar)', background: '#232326', color: 'hsl(var(--accent))' }} aria-label={BRAND.name}>
            <Mark size={26} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="type-micro truncate" style={{ color: 'var(--top-grey)' }}>
              {limited ? 'صلاحياتك محددة من الأدمن الأعلى' : 'الأدمن الأعلى · كل الصلاحيات'}
            </p>
            <p className="type-title mt-0.5 truncate" style={{ color: '#FFFFFF' }}>لوحة الإدارة</p>
          </div>
          <ShieldCheck size={24} strokeWidth={1.8} style={{ color: limited ? 'hsl(var(--muted-foreground))' : 'hsl(var(--accent))' }} />
        </div>

        {limited && (
          <div className="ref-rise ref-rise-2 mt-[var(--sp-4)] flex items-start"
            style={{ padding: 'var(--sp-3) var(--sp-4)', gap: 'var(--sp-3)', background: 'rgba(49,108,241,.12)', border: '1px solid rgba(49,108,241,.35)', borderRadius: 'var(--r-tile)' }}>
            <span className="type-caption" style={{ color: '#C9D8FF', lineHeight: 1.6 }}>
              مسموح لك بـ {PERM_LABELS.filter((p) => p.key === 'materials' || p.key === 'exams').map((p) => p.label).join(' و ')} بس. الباقي مقفول، ولو محتاجه كلّم الأدمن الأعلى.
            </span>
          </div>
        )}

        <div className="ref-rise ref-rise-3 grid grid-cols-2" style={{ marginTop: 'var(--row-gap)', gap: 'var(--card-gap)' }}>
          <StatCard label="الطلاب" figure={full ? '24' : '0'} icon="/icons/books.webp" accent href="/preview/admin/students" />
          <StatCard label="الملخصات" figure={full ? '7' : '0'} icon="/icons/memo.webp" href="/preview/admin/content" />
          <StatCard label="الاختبارات" figure={full ? '3' : '0'} icon="/icons/clipboard.webp" href="/preview/admin/content" />
          <StatCard label="المحاضرات" figure={full ? '4' : '0'} icon="/icons/play_button.webp" href="/preview/admin/content" />
        </div>

        <div className="ref-rise ref-rise-4" style={{ marginTop: 'var(--section-gap)' }}>
          <div className="flex items-baseline justify-between">
            <h2 className="type-heading" style={{ color: '#FFFFFF' }}>آخر النشر</h2>
            <Link href="/preview/admin/content" className="type-caption" style={{ color: 'hsl(var(--accent))' }}>الكل</Link>
          </div>
          <div style={{ marginTop: 'var(--sp-3)' }}>
            {state === 'error' ? (
              <div style={{ background: 'var(--card-fill)', borderRadius: 'var(--r-tile)', padding: 'var(--card-pad)' }}>
                <p className="type-body" style={{ color: 'hsl(var(--muted-foreground))' }}>مفيش حاجة تتعرض دلوقتي.</p>
              </div>
            ) : !full ? (
              <div style={{ background: 'var(--card-fill)', borderRadius: 'var(--r-tile)', padding: 'var(--card-pad)' }}>
                <p className="type-title" style={{ color: '#FFFFFF' }}>لسه منشرتش حاجة</p>
                <p className="type-caption mt-1.5" style={{ color: 'hsl(var(--muted-foreground))' }}>أول ملخص أو اختبار تنشره هيظهر هنا.</p>
              </div>
            ) : (
              <ListCard>
                <Row obj="memo" title="ملخص ١ · الرياضة" meta="منشور · من ٣ ساعات" href="/preview/admin/content" first
                  trailing={<Chip tone="blue">منشور</Chip>} />
                <Row obj="clipboard" title="اختبار ١ · المحاسبة" meta="مسودة · ١٠ أسئلة" href="/preview/admin/content"
                  trailing={<Chip>مسودة</Chip>} />
              </ListCard>
            )}
          </div>
        </div>

        {!limited && (
          <div className="ref-rise ref-rise-5" style={{ marginTop: 'var(--section-gap)' }}>
            <div className="flex items-baseline justify-between">
              <h2 className="type-heading" style={{ color: '#FFFFFF' }}>الأدمن</h2>
              <Link href="/preview/admin/admins" className="type-caption" style={{ color: 'hsl(var(--accent))' }}>الصلاحيات</Link>
            </div>
            <div style={{ marginTop: 'var(--sp-3)' }}>
              <ListCard>
                <Row icon={<ShieldCheck size={18} strokeWidth={2} />} title="أحمد كيوان" meta="أدمن أعلى · كل الصلاحيات"
                  href="/preview/admin/admins" first trailing={<Chip tone="blue">أنت</Chip>} />
                <Row icon={<ShieldCheck size={18} strokeWidth={2} />} title="أدمن ١" meta="ملخصات وامتحانات"
                  href="/preview/admin/admins?edit=2" trailing={<ChevronLeft size={18} strokeWidth={2.2} style={{ color: 'hsl(var(--muted-foreground))' }} />} />
              </ListCard>
            </div>
          </div>
        )}

        <p className="type-micro mt-[var(--sp-5)] text-center" style={{ color: 'rgba(255,255,255,.32)' }}>
          {state === 'error' ? 'مش قادر أجيب الأرقام دلوقتي.' : `${ar(0)} طلبات مستنية`}
        </p>

        <SanadNav active="الرئيسية" area="admin" />
      </Screen>
    </div>
  );
}
