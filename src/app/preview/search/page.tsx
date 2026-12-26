import type { Metadata } from 'next';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { SanadNav } from '@/components/sanad-nav';
import { Chip, Chips, Empty, ListCard, Row, Screen, readInset, readState } from '@/components/sanad/ui';

export const metadata: Metadata = { title: 'البحث', robots: { index: false } };

/* one field over everything the student can reach: subjects, summaries, exams,
   lectures. Sections only appear when they have a hit. */
export default async function SearchPage({ searchParams }: {
  searchParams: Promise<{ state?: string; q?: string; inset?: string }>;
}) {
  const sp = (await searchParams) ?? {};
  const state = readState(sp.state);
  const inset = readInset(sp.inset);
  const q = sp.q ?? '';
  const full = state === 'full';

  return (
    <div data-palette="blue" className="sanad-page min-h-dvh" style={{ background: 'var(--ground)' }}>
      <Screen inset={inset}>
        <div className="ref-rise flex items-center" style={{ gap: 'var(--sp-3)' }}>
          <label className="flex flex-1 items-center rounded-[var(--r-pill)]"
            style={{ height: 'var(--search-h)', background: '#000000', padding: '0 var(--sp-5)' }}>
            <Search size={20} strokeWidth={2.2} className="shrink-0" style={{ color: 'var(--search-ink)' }} />
            <input defaultValue={q} placeholder="ابحث في المواد والملخصات…" aria-label="ابحث"
              className="type-body flex-1 bg-transparent outline-none"
              style={{ color: '#FFFFFF', marginInlineStart: 'var(--sp-3)', caretColor: 'hsl(var(--accent))' }} />
          </label>
          <Link href="/preview/home" className="type-caption shrink-0" style={{ color: 'hsl(var(--accent))' }}>إلغاء</Link>
        </div>

        <div className="ref-rise ref-rise-2" style={{ marginTop: 'var(--sp-4)' }}>
          <Chips>
            <Chip label="الكل" href={`/preview/search?state=${state}`} active />
            <Chip label="المواد" href={`/preview/search?state=${state}`} />
            <Chip label="الملخصات" href={`/preview/search?state=${state}`} />
            <Chip label="الاختبارات" href={`/preview/search?state=${state}`} />
            <Chip label="المحاضرات" href={`/preview/search?state=${state}`} />
          </Chips>
        </div>

        <div className="ref-rise ref-rise-3" style={{ marginTop: 'var(--sp-5)' }}>
          {state === 'error' ? (
            <Empty title="البحث مش شغال دلوقتي" body="محتاج نت عشان أدور في المحتوى. جرّب تاني." />
          ) : !full ? (
            <Empty title="اكتب حاجة" body="اسم مادة، أو كلمة من ملخص، أو رقم اختبار." />
          ) : (
            <>
              <div>
                <h2 className="type-heading" style={{ color: '#FFFFFF' }}>المواد</h2>
                <div style={{ marginTop: 'var(--sp-2)' }}>
                  <ListCard>
                    <Row obj="abacus" title="المحاسبة" meta="٠ محاضرة · ٠ اختبار" href="/preview/subjects/accounting" first />
                  </ListCard>
                </div>
              </div>
              <div style={{ marginTop: 'var(--section-gap)' }}>
                <h2 className="type-heading" style={{ color: '#FFFFFF' }}>الملخصات</h2>
                <div style={{ marginTop: 'var(--sp-2)' }}>
                  <ListCard>
                    <Row obj="memo" title="ملخص ١" meta="المحاسبة · ١٢ صفحة" href="/preview/library/1" first />
                  </ListCard>
                </div>
              </div>
              <div style={{ marginTop: 'var(--section-gap)' }}>
                <h2 className="type-heading" style={{ color: '#FFFFFF' }}>الاختبارات</h2>
                <div style={{ marginTop: 'var(--sp-2)' }}>
                  <ListCard>
                    <Row obj="clipboard" title="اختبار ١" meta="المحاسبة · ١٠ أسئلة" href="/preview/exams/1" first />
                  </ListCard>
                </div>
              </div>
            </>
          )}
        </div>

        <SanadNav active="الرئيسية" />
      </Screen>
    </div>
  );
}
