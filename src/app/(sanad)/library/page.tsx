import Link from 'next/link';
import { ChevronLeft, Star } from 'lucide-react';
import { requireUser } from '../../../lib/session';
import { q } from '../../../lib/db';
import { cleanMaterialTitle, formatBytes, formatDate } from '../../../lib/format';
import { toggleFavorite } from '../../(app)/library/actions';
import { SanadNav } from '../../../components/sanad-nav';
import { SanadHeader } from '../../../components/sanad-header';
import { Chip, Chips, Empty, Screen } from '../../../components/sanad/ui';

export const dynamic = 'force-dynamic';

/* الملخصات — presentation only. The same two queries: the published subjects for
   the chips, and the published materials with the student's own view and
   favourite state. The favourite still posts to the same server action. */
export default async function LibraryPage({ searchParams }: { searchParams: Promise<{ subject?: string }> }) {
  const user = await requireUser();
  const { subject } = await searchParams;

  const [subjects, rows] = await Promise.all([
    q<{ slug: string; name_ar: string }>(`select slug, name_ar from commerce.subjects where is_published order by sort_order asc`),
    q<{
      id: string; title: string; description: string | null; file_name: string; byte_size: number;
      page_count: number | null; created_at: string; subject_name: string; subject_slug: string;
      unit_title: string | null; last_page: number | null; favorite: boolean;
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

  const line = rows.length === 0 ? 'مفيش ملخصات لسه' : `${new Intl.NumberFormat('ar-EG').format(rows.length)} ملخص`;

  return (
    <div data-palette="blue" className="sanad-page min-h-dvh" style={{ background: 'var(--ground)' }}>
      <Screen>
        <div className="ref-rise"><SanadHeader line={line} /></div>

        <div className="ref-rise ref-rise-2 flex items-baseline justify-between" style={{ marginTop: 'var(--sp-5)' }}>
          <h1 className="type-heading" style={{ color: '#FFFFFF' }}>الملخصات</h1>
          <span className="type-micro" style={{ color: 'hsl(var(--muted-foreground))' }}>{rows.length === 0 ? '٠' : `${rows.length}`}</span>
        </div>

        {subjects.length > 0 && (
          <div className="ref-rise ref-rise-3" style={{ marginTop: 'var(--sp-3)' }}>
            <Chips>
              <Chip label="كل المواد" href="/library" active={!subject} />
              {subjects.map((s) => (
                <Chip key={s.slug} label={s.name_ar} href={`/library?subject=${s.slug}`} active={subject === s.slug} />
              ))}
            </Chips>
          </div>
        )}

        <div className="ref-rise ref-rise-4" style={{ marginTop: 'var(--sp-4)' }}>
          {rows.length === 0 ? (
            <Empty title="مفيش ملفات لسه" body="أول ما تنزل ملخصات، هتلاقيها هنا مرتبة بالمادة والوحدة." />
          ) : (
            <div className="overflow-hidden divide-y divide-[rgba(255,255,255,.07)]"
              style={{ background: 'var(--card-fill)', borderRadius: 'var(--r-tile)' }}>
              {rows.map((m, i) => (
                <div key={m.id} className="flex items-center"
                  style={{ padding: i === 0 ? 'var(--sp-4) var(--card-pad) var(--sp-3)' : 'var(--sp-3) var(--card-pad)', gap: 'var(--sp-2)' }}>
                  <Link href={`/library/${m.id}`} className="flex min-w-0 flex-1 items-center" style={{ gap: 'var(--sp-3)' }}>
                    <span className="sanad-object shrink-0 select-none" aria-hidden
                      style={{ width: 'var(--row-obj)', height: 'var(--row-obj)', ['--obj' as string]: 'url(/icons/memo.webp)' }} />
                    <span className="min-w-0 flex-1">
                      <span className="type-body block truncate" style={{ color: '#FFFFFF', fontWeight: 700, fontFamily: "'SanadBold', 'SanadDisplay', system-ui, sans-serif" }}>
                        {cleanMaterialTitle(m.title)}
                      </span>
                      <span className="type-micro mt-1 block truncate" style={{ color: 'hsl(var(--muted-foreground))' }}>
                        {[m.subject_name, m.unit_title, m.page_count ? `${m.page_count} صفحة` : null, formatBytes(m.byte_size), formatDate(m.created_at)]
                          .filter(Boolean).join(' · ')}
                      </span>
                      {m.last_page ? (
                        <span className="type-micro mt-1 block" style={{ color: '#9DBAFF' }}>
                          وصلت لصفحة <span className="sanad-fig">{m.last_page}</span>
                        </span>
                      ) : null}
                    </span>
                  </Link>

                  <form action={toggleFavorite}>
                    <input type="hidden" name="materialId" value={m.id} />
                    <button type="submit" aria-label={m.favorite ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
                      className="grid place-items-center rounded-full"
                      style={{
                        width: 'var(--sp-7)', height: 'var(--sp-7)',
                        border: `1px solid ${m.favorite ? 'hsl(var(--accent))' : 'rgba(255,255,255,.14)'}`,
                        color: m.favorite ? 'hsl(var(--accent))' : 'rgba(255,255,255,.45)',
                      }}>
                      <Star size={15} strokeWidth={1.9} fill={m.favorite ? 'currentColor' : 'none'} />
                    </button>
                  </form>

                  <ChevronLeft size={18} strokeWidth={2.2} className="shrink-0" style={{ color: 'hsl(var(--muted-foreground))' }} />
                </div>
              ))}
            </div>
          )}
        </div>

        <SanadNav active="المواد" />
      </Screen>
    </div>
  );
}
