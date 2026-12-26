import { BRAND } from '@/lib/brand';
import { notFound } from 'next/navigation';
import { Star } from 'lucide-react';
import { requireUser } from '../../../../lib/session';
import { one } from '../../../../lib/db';
import { cleanMaterialTitle, formatBytes, formatDate } from '../../../../lib/format';
import nextDynamic from 'next/dynamic';

const PdfReader = nextDynamic(() => import('../../../../components/pdf-reader').then((m) => m.PdfReader), {
  loading: () => <div className="skel" style={{ height: 'var(--sheet-h)', borderRadius: 'var(--r-tile)' }} />,
});
import { toggleFavorite } from '@/app/(app)/library/actions';
import { ShareSheet } from '../../../../components/share-sheet';
import { MaterialDone } from '../../../../components/material-done';
import { StudyModeToggle } from '../../../../components/study-mode';
import { EIGHT } from '../../../../lib/features';
import { Back, Screen } from '../../../../components/sanad/ui';

export const dynamic = 'force-dynamic';

/* الملخص — presentation only. Same query, same favourite action, same four
   controls behind the same EIGHT flag, and the same reader component. What is
   new is the chrome around it: the sheet gets the whole width and the facts sit
   above it in one line. */
export default async function MaterialPage({ params }: { params: Promise<{ materialId: string }> }) {
  const { materialId } = await params;
  const user = await requireUser();

  const material = await one<{
    id: string; title: string; description: string | null; file_name: string; byte_size: number;
    page_count: number | null; created_at: string; download_allowed: boolean;
    subject_name: string; subject_slug: string; unit_title: string | null;
    last_page: number | null; favorite: boolean; done: boolean;
  }>(
    `select m.id, m.title, m.description, m.file_name, m.byte_size, m.page_count, m.created_at, m.download_allowed,
            s.name_ar as subject_name, s.slug as subject_slug, u.title as unit_title,
            mv.last_page, (f.material_id is not null) as favorite,
            exists(select 1 from commerce.material_done d where d.material_id = m.id and d.user_id = $2) as done
       from commerce.materials m
       join commerce.subjects s on s.id = m.subject_id
       left join commerce.units u on u.id = m.unit_id
       left join commerce.material_views mv on mv.material_id = m.id and mv.user_id = $2
       left join commerce.favorites f on f.material_id = m.id and f.user_id = $2
      where m.id = $1 and m.is_published`,
    [materialId, user.id],
  );
  if (!material) notFound();

  const facts = [
    material.page_count ? `${material.page_count} صفحة` : null,
    formatBytes(material.byte_size),
    formatDate(material.created_at),
  ].filter(Boolean).join(' · ');

  return (
    <div data-palette="blue" className="sanad-page min-h-dvh" style={{ background: 'var(--ground)' }}>
      <Screen bottom="none">
        <div className="ref-rise">
          <Back href="/library" title={cleanMaterialTitle(material.title)} sub={`${material.subject_name}${material.unit_title ? ` · ${material.unit_title}` : ''}`} />
        </div>

        <p className="type-micro mt-[var(--sp-3)]" style={{ color: 'hsl(var(--muted-foreground))' }}>
          {facts}
          {material.last_page ? <> · وصلت لصفحة <span className="sanad-fig" style={{ color: '#FFFFFF' }}>{material.last_page}</span></> : null}
        </p>

        {material.description && (
          <p className="type-caption mt-[var(--sp-2)]" style={{ color: 'rgba(255,255,255,.62)', lineHeight: 1.6 }}>
            {material.description}
          </p>
        )}

        <div className="ref-rise ref-rise-2 flex items-center" style={{ marginTop: 'var(--sp-4)', gap: 'var(--sp-2)', flexWrap: 'wrap' }}>
          <form action={toggleFavorite}>
            <input type="hidden" name="materialId" value={material.id} />
            <button type="submit"
              className="type-micro flex items-center justify-center rounded-[var(--r-pill)]"
              style={{
                height: 'var(--sp-8)', paddingInline: 'var(--sp-4)', gap: 'var(--sp-2)',
                border: `1px solid ${material.favorite ? 'hsl(var(--accent))' : 'rgba(255,255,255,.14)'}`,
                color: material.favorite ? 'hsl(var(--accent))' : 'rgba(255,255,255,.7)',
              }}>
              <Star size={14} strokeWidth={1.9} fill={material.favorite ? 'currentColor' : 'none'} />
              {material.favorite ? 'في المفضلة' : 'أضف للمفضلة'}
            </button>
          </form>
          {EIGHT ? <MaterialDone materialId={material.id} initial={material.done} /> : null}
          {EIGHT ? <StudyModeToggle /> : null}
          {EIGHT ? (
            <ShareSheet
              title={`ملخص: ${cleanMaterialTitle(material.title)}`}
              subtitle={`${material.subject_name}${material.unit_title ? ` · ${material.unit_title}` : ''}`}
              url={`${BRAND.siteUrl}/library/${material.id}`}
            />
          ) : null}
        </div>

        <div className="ref-rise ref-rise-3" style={{ marginTop: 'var(--sp-4)', paddingBottom: 'var(--sp-6)' }}>
          <PdfReader materialId={material.id} initialPage={material.last_page ?? 1} downloadAllowed={material.download_allowed} />
        </div>
      </Screen>
    </div>
  );
}
