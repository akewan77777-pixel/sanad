import type { Metadata } from 'next';
import Link from 'next/link';
import { Plus, Search } from 'lucide-react';
import { SanadNav } from '@/components/sanad-nav';
import { Empty, ListCard, Screen, ar, nameInk, readInset, readState } from '@/components/sanad/ui';

export const metadata: Metadata = { title: 'الطلاب', robots: { index: false } };

const STUDENTS = [
  { name: 'طالب ١', meta: 'المحاسبة · ٠١٠•••• ١٢٣٤', state: 'نشط' },
  { name: 'طالب ٢', meta: 'الرياضة · ٠١٠•••• ٥٥٦٦', state: 'نشط' },
  { name: 'طالب ٣', meta: 'القانون · ٠١١•••• ٩٩٨٨', state: 'موقوف' },
  { name: 'طالب ٤', meta: 'الإدارة · ٠١٢•••• ٣٣٢٢', state: 'نشط' },
];

export default async function AdminStudents({ searchParams }: {
  searchParams: Promise<{ state?: string; inset?: string }>;
}) {
  const sp = (await searchParams) ?? {};
  const state = readState(sp.state);
  const inset = readInset(sp.inset);
  const full = state === 'full';

  return (
    <div data-palette="blue" className="sanad-page min-h-dvh" style={{ background: 'var(--ground)' }}>
      <Screen inset={inset}>
        <div className="ref-rise flex items-baseline justify-between">
          <h1 className="type-heading" style={{ color: '#FFFFFF' }}>الطلاب</h1>
          <span className="type-micro" style={{ color: 'hsl(var(--muted-foreground))' }}>{full ? `${ar(24)} طالب` : '٠'}</span>
        </div>

        <div className="ref-rise ref-rise-2 mt-[var(--sp-4)]">
          <label className="flex items-center rounded-[var(--r-pill)]"
            style={{ height: 'var(--search-h)', background: '#000000', padding: '0 var(--sp-5)' }}>
            <Search size={20} strokeWidth={2.2} className="shrink-0" style={{ color: 'var(--search-ink)' }} />
            <input placeholder="ابحث بالاسم أو الرقم…" aria-label="ابحث في الطلاب"
              className="type-body flex-1 bg-transparent outline-none"
              style={{ color: '#FFFFFF', marginInlineStart: 'var(--sp-3)', caretColor: 'hsl(var(--accent))' }} />
          </label>
        </div>

        <div className="ref-rise ref-rise-3 mt-[var(--sp-4)]">
          {state === 'error' ? (
            <Empty title="مش قادر أجيب الطلاب" body="الاتصال بالسيرفر اتقطع. جرّب تاني بعد شوية." />
          ) : !full ? (
            <Empty title="مفيش طلاب لسه" body="الطلاب بيدخلوا من شاشة التسجيل، وأول ما يسجلوا هتلاقيهم هنا." />
          ) : (
            <ListCard>
              {STUDENTS.map((s, i) => (
                <Link key={s.name} href="/preview/admin/students/1" className="flex w-full items-center text-start"
                  style={{ padding: i === 0 ? 'var(--sp-4) var(--card-pad) var(--sp-3)' : 'var(--sp-3) var(--card-pad)', gap: 'var(--sp-3)', minHeight: 'var(--row-h-sm)' }}>
                  <span className="grid shrink-0 place-items-center rounded-full"
                    style={{ width: 'var(--row-obj)', height: 'var(--row-obj)', background: '#2B2B2B', color: '#FFFFFF' }}>
                    <span style={{ fontSize: 'var(--fs-caption)', fontFamily: "'SanadBold', 'SanadDisplay', system-ui, sans-serif" }}>{s.name.split(' ')[1]}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="type-body block truncate" style={nameInk}>{s.name}</span>
                    <span className="type-micro mt-1 block truncate" style={{ color: 'hsl(var(--muted-foreground))' }}>{s.meta}</span>
                  </span>
                  <span className="type-micro shrink-0 rounded-[var(--r-pill)]"
                    style={{
                      padding: 'var(--sp-1) var(--sp-3)',
                      background: s.state === 'نشط' ? 'rgba(63,209,107,.14)' : 'rgba(240,72,79,.14)',
                      color: s.state === 'نشط' ? '#7BE39B' : '#FF9A9D',
                    }}>
                    {s.state}
                  </span>
                </Link>
              ))}
            </ListCard>
          )}
        </div>

        <div className="ref-rise ref-rise-4" style={{ marginTop: 'var(--sp-5)' }}>
          <Link href="/preview/admin/students/1" className="type-title flex items-center justify-center rounded-[var(--r-pill)]"
            style={{ height: 'var(--btn-h)', gap: 'var(--sp-2)', background: 'hsl(var(--accent))', color: '#FFFFFF' }}>
            <Plus size={18} strokeWidth={2.6} />
            إضافة طالب
          </Link>
        </div>

        <SanadNav active="الطلاب" area="admin" />
      </Screen>
    </div>
  );
}
