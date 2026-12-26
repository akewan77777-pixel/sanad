import type { Metadata } from 'next';
import { Download, ListChecks, NotebookPen, Play, Share2 } from 'lucide-react';
import { Back, Empty, ListCard, Row, Screen, readInset, readState } from '@/components/sanad/ui';

export const metadata: Metadata = { title: 'المحاضرة', robots: { index: false } };

/* the player screen: the video owns the top, everything else is one column of
   facts under it. Chapters are the lecture's own timeline, not decoration. */
const CHAPTERS = [
  { at: '00:00', title: 'المقدمة' },
  { at: '03:12', title: 'تعريف المصطلحات' },
  { at: '07:45', title: 'مثال محلول' },
  { at: '11:20', title: 'الخلاصة' },
];

export default async function Lecture({ searchParams }: {
  searchParams: Promise<{ state?: string; inset?: string }>;
}) {
  const sp = (await searchParams) ?? {};
  const state = readState(sp.state);
  const inset = readInset(sp.inset);
  const full = state === 'full';

  return (
    <div data-palette="blue" className="sanad-page min-h-dvh" style={{ background: 'var(--ground)' }}>
      <Screen inset={inset} bottom="none">
        <div className="ref-rise"><Back href="/preview/videos" title="محاضرة ١" sub="المحاسبة · ١٢:٤٠" /></div>

        <div className="ref-rise ref-rise-2 mt-[var(--sp-4)] overflow-hidden"
          style={{ aspectRatio: '16 / 9', background: '#000000', borderRadius: 'var(--r-tile)', border: '1px solid rgba(255,255,255,.07)' }}>
          <div className="grid h-full w-full place-items-center">
            <span className="grid place-items-center rounded-full" aria-hidden
              style={{ width: 'var(--fab)', height: 'var(--fab)', background: 'rgba(255,255,255,.10)', border: '1px solid rgba(255,255,255,.24)', color: '#FFFFFF' }}>
              <Play size={26} strokeWidth={2} fill="currentColor" />
            </span>
          </div>
        </div>

        <div className="ref-rise ref-rise-3 flex items-center" style={{ marginTop: 'var(--sp-4)', gap: 'var(--sp-2)' }}>
          {[
            { Icon: Download, label: 'تنزيل' },
            { Icon: NotebookPen, label: 'ملاحظات' },
            { Icon: Share2, label: 'مشاركة' },
          ].map(({ Icon, label }) => (
            <span key={label} className="type-micro flex items-center justify-center rounded-[var(--r-pill)]"
              style={{ height: 'var(--sp-8)', paddingInline: 'var(--sp-4)', gap: 'var(--sp-2)', background: 'var(--card-fill)', color: '#FFFFFF' }}>
              <Icon size={15} strokeWidth={2.2} />
              {label}
            </span>
          ))}
        </div>

        <div className="ref-rise ref-rise-4" style={{ marginTop: 'var(--sp-6)' }}>
          <h2 className="type-heading" style={{ color: '#FFFFFF' }}>المحتوى</h2>
          <div style={{ marginTop: 'var(--sp-3)' }}>
            {state === 'error' ? (
              <Empty title="الفيديو مش راضي يشتغل" body="المحاضرة موجودة، بس التشغيل اتقطع. جرّب تاني." />
            ) : !full ? (
              <Empty title="الفيديو لسه بيتجهز" body="التسجيل بيرفع، وأول ما يخلص هيتشغل من هنا." />
            ) : (
              <ListCard>
                {CHAPTERS.map((c, i) => (
                  <Row key={c.at} icon={<ListChecks size={18} strokeWidth={2} />} title={c.title}
                    meta={`يبدأ عند ${c.at}`} first={i === 0} />
                ))}
              </ListCard>
            )}
          </div>
        </div>
      </Screen>
    </div>
  );
}
