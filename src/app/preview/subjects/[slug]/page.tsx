import type { Metadata } from 'next';
import { SanadNav } from '@/components/sanad-nav';
import { Back, Chip, Chips, Empty, ListCard, Obj, Row, Screen, ar, readInset, readState } from '@/components/sanad/ui';
import { bySlug } from '@/app/preview/subjects-data';

export const metadata: Metadata = { title: 'المادة', robots: { index: false } };

const TABS = [
  { key: 'lectures', label: 'المحاضرات' },
  { key: 'materials', label: 'الملخصات' },
  { key: 'exams', label: 'الاختبارات' },
];

/* numbered placeholders: the app has no content yet, so nothing here claims a
   title it does not have. The real rows carry what the admin publishes. */
const ROWS = {
  lectures: [
    { obj: 'play_button', title: 'محاضرة ١', meta: '١٢:٤٠ · اتفرجت عليها' },
    { obj: 'play_button', title: 'محاضرة ٢', meta: '٠٨:١٥ · لسه' },
  ],
  materials: [
    { obj: 'memo', title: 'ملخص ١', meta: '١٢ صفحة · PDF' },
    { obj: 'memo', title: 'ملخص ٢', meta: '٦ صفحات · PDF' },
  ],
  exams: [
    { obj: 'clipboard', title: 'اختبار ١', meta: '١٠ أسئلة · ١٥ دقيقة' },
  ],
} as const;

function Counts({ items }: { items: { label: string; value: string }[] }) {
  return (
    <div className="flex" style={{ background: 'var(--card-fill)', borderRadius: 'var(--r-tile)' }}>
      {items.map((it, i) => (
        <div key={it.label} className="flex flex-1 items-center">
          {i > 0 && <span aria-hidden style={{ width: 'var(--hairline)', height: 'var(--sp-7)', background: 'rgba(255,255,255,.10)' }} />}
          <div className="flex flex-1 flex-col items-center" style={{ paddingBlock: 'var(--sp-3)', gap: 'var(--sp-1)' }}>
            <span className="sanad-fig" style={{ fontSize: 'var(--fs-figure)', color: '#FFFFFF', lineHeight: 1 }}>{it.value}</span>
            <span className="type-micro" style={{ color: 'hsl(var(--muted-foreground))' }}>{it.label}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

export default async function SubjectPage({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ state?: string; tab?: string; inset?: string }>;
}) {
  const { slug } = await params;
  const sp = (await searchParams) ?? {};
  const subject = bySlug(slug);
  const state = readState(sp.state);
  const inset = readInset(sp.inset);
  const full = state === 'full';
  const tab = (TABS.find((t) => t.key === sp.tab)?.key ?? 'lectures') as keyof typeof ROWS;
  const name = subject?.name ?? 'المادة';

  return (
    <div data-palette="blue" className="sanad-page min-h-dvh" style={{ background: 'var(--ground)' }}>
      <Screen inset={inset}>
        <div className="ref-rise"><Back href="/preview/subjects" title={name} sub="المادة" /></div>

        <div className="ref-rise ref-rise-2 flex items-center" style={{ marginTop: 'var(--sp-5)', gap: 'var(--sp-4)' }}>
          {subject && <Obj name={subject.icon} size="calc(var(--object) * 1.4)" />}
          <div className="min-w-0 flex-1">
            <h1 className="type-title truncate" style={{ color: '#FFFFFF' }}>{name}</h1>
            <p className="type-micro mt-1" style={{ color: 'hsl(var(--muted-foreground))' }}>
              {full ? `${ar(2)} محاضرة · ${ar(2)} ملخص · ${ar(1)} اختبار` : 'مفيش حاجة منشورة لسه'}
            </p>
          </div>
        </div>

        <div className="ref-rise ref-rise-3" style={{ marginTop: 'var(--sp-5)' }}>
          <Counts items={[
            { label: 'محاضرات', value: full ? '2' : '0' },
            { label: 'ملخصات', value: full ? '2' : '0' },
            { label: 'اختبارات', value: full ? '1' : '0' },
          ]} />
        </div>

        <div className="ref-rise ref-rise-4" style={{ marginTop: 'var(--sp-5)' }}>
          <Chips>
            {TABS.map((t) => (
              <Chip key={t.key} label={t.label} active={t.key === tab}
                href={`/preview/subjects/${slug}?state=${state}&tab=${t.key}`} />
            ))}
          </Chips>
        </div>

        <div className="ref-rise ref-rise-5" style={{ marginTop: 'var(--sp-4)' }}>
          {state === 'error' ? (
            <Empty title="مش قادر أجيب حاجة دلوقتي" body="الاتصال اتقطع قبل ما المحتوى يوصل. جرّب تاني بعد شوية." />
          ) : !full ? (
            <Empty title="مفيش حاجة هنا لسه" body="أول ما الإدارة تنشر محتوى المادة دي، هتلاقيه هنا." />
          ) : (
            <ListCard>
              {ROWS[tab].map((r, i) => (
                <Row key={r.title} obj={r.obj} title={r.title} meta={r.meta} first={i === 0}
                  href={tab === 'exams' ? '/preview/exams/1' : tab === 'materials' ? '/preview/library/1' : '/preview/videos/1'} />
              ))}
            </ListCard>
          )}
        </div>

        <SanadNav active="المواد" />
      </Screen>
    </div>
  );
}
