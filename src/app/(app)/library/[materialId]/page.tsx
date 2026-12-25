import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from '../../../../components/icons/ArrowLeft';
import { Star } from '../../../../components/icons/Star';
import { requireUser } from '../../../../lib/session';
import { one } from '../../../../lib/db';
import { cleanMaterialTitle, formatBytes, formatDate } from '../../../../lib/format';
import nextDynamic from 'next/dynamic';

const PdfReader = nextDynamic(() => import('../../../../components/pdf-reader').then((m) => m.PdfReader), {
  loading: () => <div className="sand mt-4 h-[60vh] rounded-[26px]" />,
});
import { toggleFavorite } from '../actions';
import { ShareSheet } from '../../../../components/share-sheet';
import { MaterialDone } from '../../../../components/material-done';
import { StudyModeToggle } from '../../../../components/study-mode';
import { EIGHT } from '../../../../lib/features';

export const dynamic = 'force-dynamic';

export default async function MaterialPage({ params }: { params: Promise<{ materialId: string }> }) {
  const { materialId } = await params;
  const user = await requireUser();

  const material = await one<{
    id: string;
    title: string;
    description: string | null;
    file_name: string;
    byte_size: number;
    page_count: number | null;
    created_at: string;
    download_allowed: boolean;
    subject_name: string;
    subject_slug: string;
    unit_title: string | null;
    last_page: number | null;
    favorite: boolean;
    done: boolean;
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

  return (
    <div className="mx-auto max-w-[1240px]">
      <Link href="/library" className="inline-flex items-center gap-1.5 text-[12px] text-muted transition-colors hover:text-ivory dark:hover:text-ivory">
        <ArrowLeft className="h-3.5 w-3.5 rotate-180" strokeWidth={1.8} /> المكتبة
      </Link>

      <header className="mt-5 flex flex-wrap items-start justify-between gap-4 pb-6">
        <div className="min-w-0">
          <p className="eyebrow">
            {material.subject_name}
            {material.unit_title ? ` · ${material.unit_title}` : ''}
          </p>
          <h1 className="mt-2.5 font-display text-[clamp(1.3rem,2.8vw,1.9rem)] font-medium text-ivory dark:text-ivory">{cleanMaterialTitle(material.title)}</h1>
          {material.description ? <p className="mt-2 max-w-[64ch] text-[13px] leading-7 text-soft">{material.description}</p> : null}
          <p className="num mt-2 text-[11px] text-muted">
            {formatDate(material.created_at)} · {formatBytes(material.byte_size)}
            {material.page_count ? ` · ${material.page_count} صفحة` : ''}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <form action={toggleFavorite}>
            <input type="hidden" name="materialId" value={material.id} />
            <button
              type="submit"
              className={`inline-flex h-10 items-center gap-2 rounded-2xl border px-3.5 text-[12.5px] transition-colors ${material.favorite ? 'border-lime text-lime-ink' : 'border-tint/15 text-ivory/70 hover:border-lime dark:border-ivory/20 dark:text-ivory/70'}`}
            >
              <Star className="h-4 w-4" strokeWidth={1.7} fill={material.favorite ? 'currentColor' : 'none'} />
              {material.favorite ? 'في المفضلة' : 'أضف للمفضلة'}
            </button>
          </form>
          {EIGHT ? <MaterialDone materialId={material.id} initial={material.done} /> : null}
          {EIGHT ? <StudyModeToggle /> : null}
          {EIGHT ? <ShareSheet
            title={`ملخص: ${cleanMaterialTitle(material.title)}`}
            subtitle={`${material.subject_name}${material.unit_title ? ` · ${material.unit_title}` : ''}`}
            url={`https://kewex.vercel.app/library/${material.id}`}
          /> : null}
        </div>
      </header>

      <div className="mt-6">
        <PdfReader materialId={material.id} initialPage={material.last_page ?? 1} downloadAllowed={material.download_allowed} />
      </div>
    </div>
  );
}
