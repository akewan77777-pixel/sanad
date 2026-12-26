import type { Metadata } from 'next';
import Link from 'next/link';
import { Ban, Mail, Phone } from 'lucide-react';
import { SanadNav } from '@/components/sanad-nav';
import { Back, ListCard, Row, Screen, Strip, ar, readInset, readState } from '@/components/sanad/ui';

export const metadata: Metadata = { title: 'طالب', robots: { index: false } };

/* one student, from the admin's side: who he is, what he has done, and the two
   actions that matter. Nothing here is a guess: the counts are the app's own. */
export default async function AdminStudent({ searchParams }: {
  searchParams: Promise<{ state?: string; inset?: string }>;
}) {
  const sp = (await searchParams) ?? {};
  const state = readState(sp.state);
  const inset = readInset(sp.inset);
  const full = state === 'full';

  return (
    <div data-palette="blue" className="sanad-page min-h-dvh" style={{ background: 'var(--ground)' }}>
      <Screen inset={inset}>
        <div className="ref-rise"><Back href="/preview/admin/students" title="طالب ١" sub="المحاسبة · دفعة ٢٠٢٦" /></div>

        <div className="ref-rise ref-rise-2" style={{ marginTop: 'var(--sp-5)' }}>
          <Strip items={[
            { label: 'اختبارات', value: full ? '3' : '0', dot: '#3FD16B' },
            { label: 'متوسط', value: full ? '78%' : '—', dot: '#F5B32A' },
            { label: 'ملخصات', value: full ? '2' : '0', dot: '#8A8A8E' },
          ]} loading={state === 'loading'} />
        </div>

        <div className="ref-rise ref-rise-3" style={{ marginTop: 'var(--section-gap)' }}>
          <h2 className="type-heading" style={{ color: '#FFFFFF' }}>بياناته</h2>
          <div style={{ marginTop: 'var(--sp-3)' }}>
            <ListCard>
              <Row icon={<Mail size={17} strokeWidth={2} />} title="الإيميل" meta={full ? 'student1@example.com' : '—'} first />
              <Row icon={<Phone size={17} strokeWidth={2} />} title="الموبايل" meta={full ? '+20 10 •••• 1234' : '—'} />
            </ListCard>
          </div>
        </div>

        <div className="ref-rise ref-rise-4" style={{ marginTop: 'var(--section-gap)' }}>
          <h2 className="type-heading" style={{ color: '#FFFFFF' }}>آخر المحاولات</h2>
          <div style={{ marginTop: 'var(--sp-3)' }}>
            {!full ? (
              <div style={{ background: 'var(--card-fill)', borderRadius: 'var(--r-tile)', padding: 'var(--card-pad)' }}>
                <p className="type-caption" style={{ color: 'hsl(var(--muted-foreground))' }}>مفيش محاولات لسه.</p>
              </div>
            ) : (
              <ListCard>
                <Row obj="clipboard" title="اختبار ١ · المحاسبة" meta="٨ من ١٠ · امبارح" first />
                <Row obj="clipboard" title="اختبار ٢ · الرياضة" meta="٦ من ١٠ · من ٣ أيام" />
              </ListCard>
            )}
          </div>
        </div>

        <div className="ref-rise ref-rise-5" style={{ marginTop: 'var(--sp-5)', display: 'flex', gap: 'var(--sp-2)' }}>
          <Link href="/preview/admin/students" className="type-caption flex flex-1 items-center justify-center rounded-[var(--r-pill)]"
            style={{ height: 'var(--btn-h)', border: '1px solid rgba(255,255,255,.16)', color: '#FFFFFF', gap: 'var(--sp-2)' }}>
            <Ban size={16} strokeWidth={2.2} />
            {full ? 'وقّفه' : 'تنشيط'}
          </Link>
          <Link href="/preview/admin/students" className="type-title flex flex-1 items-center justify-center rounded-[var(--r-pill)]"
            style={{ height: 'var(--btn-h)', background: 'hsl(var(--accent))', color: '#FFFFFF' }}>
            كلمة مرور مؤقتة
          </Link>
        </div>

        <p className="type-micro mt-[var(--sp-4)] text-center" style={{ color: 'rgba(255,255,255,.32)' }}>
          {state === 'error' ? 'مش قادر أجيب بياناته دلوقتي.' : `عضو من ${ar(2)} يوم`}
        </p>

        <SanadNav active="الطلاب" area="admin" />
      </Screen>
    </div>
  );
}
