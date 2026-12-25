import Link from 'next/link';
import { ArrowLeft } from '../../../components/icons/ArrowLeft';
import { FileText } from '../../../components/icons/FileText';
import { Star } from '../../../components/icons/Star';
import { requireUser } from '../../../lib/session';
import { q } from '../../../lib/db';
import { cleanMaterialTitle, formatBytes, formatDate } from '../../../lib/format';
import { PageHeader } from '../../../components/page-header';
import { EmptyState } from '../../../components/ui';
import { SubjectChips } from '../../../components/subject-chips';
import { toggleFavorite } from './actions';

export const dynamic = 'force-dynamic';

export default async function LibraryPage({ searchParams }: { searchParams: Promise<{ subject?: string }> }) {
  const user = await requireUser();
  const { subject } = await searchParams;

  const [subjects, rows] = await Promise.all([
    q<{ slug: string; name_ar: string }>(`select slug, name_ar from commerce.subjects where is_published order by sort_order asc`),
    q<{
      id: string;
      title: string;
      description: string | null;
      file_name: string;
      byte_size: number;
      page_count: number | null;
      created_at: string;
      subject_name: string;
      subject_slug: string;
      unit_title: string | null;
      last_page: number | null;
      favorite: boolean;
    }>(
      `select m.id, m.title, m.description, m.file_name, m.byte_size, m.page_count, m.created_at,
              s.name_ar as subject_name, s.slug as subject_slug, u.title as unit_title,
              mv.last_page, (f.material_id is not null) as favorite
         from commerce.materials m
         join commerce.subjects s on s.id = m.subject_id
         left join commerce.units u on u.id = m.unit_id
         left join commerce.material_views mv on mv.material_id = m.id and mv.user_id = $1
         left join commerce.favorites f on f.material_id = m.id and f.user_id = $1
        where m.is_published and s.is_published and ($2::text is null or s.slug = $2)
        order by m.created_at desc`,
      [user.id, subject ?? null],
    ),
  ]);

  return (
    <div className="mx-auto max-w-[1160px]">
      <PageHeader eyebrow="مكتبة الملخصات" title="الملخصات" description="مكتبة ملفات أكاديمية مرتبة حسب المادة والوحدة، مع متابعة لآخر صفحة وصلت لها." />

      <SubjectChips subjects={subjects} active={subject} />

      {rows.length === 0 ? (
        <div className="mt-10" data-kx-slot="empty">
          <EmptyState title="لا توجد ملفات بعد" body="لا توجد ملخصات منشورة بعد. ستظهر هنا بمجرد إتاحتها." />
        </div>
      ) : (
        <ul className="cv-auto mt-6 space-y-3">
          {rows.map((m) => (
            <li key={m.id} className="glass gloss relative flex items-center gap-3.5 overflow-hidden rounded-[24px] px-4 py-4">
              <Link href={`/library/${m.id}`} className="group flex min-w-0 flex-1 items-center gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-lime text-[#08080D] shadow-[0_16px_34px_-18px_rgba(74,86,222,0.9)]">
                  <FileText className="h-[18px] w-[18px]" strokeWidth={1.6} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-medium text-ivory transition-colors group-hover:text-lime-deep dark:text-ivory group-hover:text-lime-ink">{cleanMaterialTitle(m.title)}</span>
                  <span className="num mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-muted">
                    <span>{m.subject_name}</span>
                    {m.unit_title ? <span>{m.unit_title}</span> : null}
                    <span>{formatDate(m.created_at)}</span>
                    <span>{formatBytes(m.byte_size)}</span>
                    {m.page_count ? <span>{m.page_count} صفحة</span> : null}
                    {m.last_page ? <span className="text-lime-ink">وصلت لصفحة {m.last_page}</span> : null}
                  </span>
                </span>
              </Link>
              <form action={toggleFavorite}>
                <input type="hidden" name="materialId" value={m.id} />
                <button
                  type="submit"
                  aria-label={m.favorite ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${m.favorite ? 'border-lime text-lime-ink' : 'border-tint/10 text-ivory/40 hover:border-lime hover:text-lime-ink dark:border-ivory/15 dark:text-ivory/40'}`}
                >
                  <Star className="h-4 w-4" strokeWidth={1.7} fill={m.favorite ? 'currentColor' : 'none'} />
                </button>
              </form>
              <Link href={`/library/${m.id}`} className="hidden h-9 w-9 items-center justify-center rounded-2xl text-ivory/30 transition-colors hover:text-lime-ink sm:inline-flex dark:text-ivory/30" aria-label="فتح">
                <ArrowLeft className="h-4 w-4" strokeWidth={1.7} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
