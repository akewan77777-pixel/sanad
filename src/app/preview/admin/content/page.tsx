import type { Metadata } from 'next';
import Link from 'next/link';
import { Lock, Plus } from 'lucide-react';
import { SanadNav } from '@/components/sanad-nav';
import { Chip, Chips, Empty, ListCard, Obj, Screen, ar, nameInk, readInset, readState } from '@/components/sanad/ui';

export const metadata: Metadata = { title: 'المحتوى', robots: { index: false } };

const TABS = [
  { key: 'materials', label: 'الملخصات' },
  { key: 'exams', label: 'الاختبارات' },
  { key: 'lectures', label: 'المحاضرات' },
];

const ROWS: Record<string, { obj: string; title: string; meta: string; state: string }[]> = {
  materials: [
    { obj: 'memo', title: 'ملخص ١ · الرياضة', meta: '٩ صفحات · PDF · ٢.٤ ميجا', state: 'منشور' },
    { obj: 'memo', title: 'ملخص ٢ · المحاسبة', meta: 'مسودة · لسه ما اترفعش', state: 'مسودة' },
  ],
  exams: [
    { obj: 'clipboard', title: 'اختبار ١ · المحاسبة', meta: '١٠ أسئلة · ١٥ دقيقة', state: 'منشور' },
  ],
  lectures: [
    { obj: 'play_button', title: 'محاضرة ١ · المحاسبة', meta: '١٢:٤٠ · بيتجهز', state: 'مسودة' },
  ],
};

export default async function AdminContent({ searchParams }: {
  searchParams: Promise<{ state?: string; tab?: string; role?: string; inset?: string }>;
}) {
  const sp = (await searchParams) ?? {};
  const state = readState(sp.state);
  const inset = readInset(sp.inset);
  const limited = sp.role === 'limited';
  const tab = (TABS.find((t) => t.key === sp.tab)?.key ?? 'materials');
  const full = state === 'full';
  const rows = ROWS[tab] ?? [];

  return (
    <div data-palette="blue" className="sanad-page min-h-dvh" style={{ background: 'var(--ground)' }}>
      <Screen inset={inset}>
        <div className="ref-rise flex items-baseline justify-between">
          <h1 className="type-heading" style={{ color: '#FFFFFF' }}>المحتوى</h1>
          <span className="type-micro" style={{ color: 'hsl(var(--muted-foreground))' }}>{full ? `${ar(4)} عنصر` : '٠'}</span>
        </div>

        <div className="ref-rise ref-rise-2" style={{ marginTop: 'var(--sp-3)' }}>
          <Chips>
            {TABS.map((t) => (
              <Chip key={t.key} label={t.label} active={t.key === tab} href={`/preview/admin/content?state=${state}&tab=${t.key}`} />
            ))}
          </Chips>
        </div>

        <div className="ref-rise ref-rise-3" style={{ marginTop: 'var(--sp-4)' }}>
          {state === 'error' ? (
            <Empty title="مش قادر أجيب المحتوى" body="الاتصال بالسيرفر اتقطع. المحتوى المنشور مش متأثر." />
          ) : !full ? (
            <Empty title="لسه مفيش حاجة" body="ابدأ بملخص أو اختبار، وهينزل للطلاب على طول بعد النشر." />
          ) : (
            <ListCard>
              {rows.map((r, i) => (
                <Link key={r.title} href="/preview/admin/content" className="flex w-full items-center text-start"
                  style={{ padding: i === 0 ? 'var(--sp-4) var(--card-pad) var(--sp-3)' : 'var(--sp-3) var(--card-pad)', gap: 'var(--sp-3)', minHeight: 'var(--row-h-sm)' }}>
                  <Obj name={r.obj} size="var(--row-obj)" />
                  <span className="min-w-0 flex-1">
                    <span className="type-body block truncate" style={nameInk}>{r.title}</span>
                    <span className="type-micro mt-1 block truncate" style={{ color: 'hsl(var(--muted-foreground))' }}>{r.meta}</span>
                  </span>
                  <span className="type-micro shrink-0 rounded-[var(--r-pill)]"
                    style={{
                      padding: 'var(--sp-1) var(--sp-3)',
                      background: r.state === 'منشور' ? 'rgba(49,108,241,.18)' : 'rgba(255,255,255,.06)',
                      border: `1px solid ${r.state === 'منشور' ? 'rgba(49,108,241,.5)' : 'rgba(255,255,255,.10)'}`,
                      color: r.state === 'منشور' ? '#C9D8FF' : 'hsl(var(--muted-foreground))',
                    }}>
                    {r.state}
                  </span>
                </Link>
              ))}
            </ListCard>
          )}
        </div>

        <div className="ref-rise ref-rise-4" style={{ marginTop: 'var(--sp-5)' }}>
          {limited && tab === 'lectures' ? (
            <div className="flex items-center justify-center rounded-[var(--r-pill)]"
              style={{ height: 'var(--btn-h)', gap: 'var(--sp-2)', border: '1px solid rgba(255,255,255,.12)', color: 'hsl(var(--muted-foreground))' }}>
              <Lock size={16} strokeWidth={2.2} />
              <span className="type-caption">نشر المحاضرات مش من صلاحياتك</span>
            </div>
          ) : (
            <Link href="/preview/admin/content" className="type-title flex items-center justify-center rounded-[var(--r-pill)]"
              style={{ height: 'var(--btn-h)', gap: 'var(--sp-2)', background: 'hsl(var(--accent))', color: '#FFFFFF' }}>
              <Plus size={18} strokeWidth={2.6} />
              نشر جديد
            </Link>
          )}
        </div>

        <SanadNav active="المحتوى" area="admin" />
      </Screen>
    </div>
  );
}
