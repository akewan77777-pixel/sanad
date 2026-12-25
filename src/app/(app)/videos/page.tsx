import Link from 'next/link';
import { ArrowLeft } from '../../../components/icons/ArrowLeft';
import { PlayCircle } from '../../../components/icons/PlayCircle';
import { requireUser } from '../../../lib/session';
import { q } from '../../../lib/db';
import { formatDuration } from '../../../lib/format';
import { PageHeader } from '../../../components/page-header';
import { EmptyState } from '../../../components/ui';

export const dynamic = 'force-dynamic';

export default async function VideosPage() {
  const user = await requireUser();
  const rows = await q<{
    subject_id: string;
    subject_name: string;
    accent: string;
    lesson_id: string;
    title: string;
    duration_seconds: number | null;
    completed_at: string | null;
    position_seconds: number | null;
    unit_title: string | null;
  }>(
    `select s.id as subject_id, s.name_ar as subject_name, s.accent, l.id as lesson_id, l.title,
            l.duration_seconds, lp.completed_at::text as completed_at, lp.position_seconds, u.title as unit_title
       from commerce.lessons l
       join commerce.subjects s on s.id = l.subject_id
       left join commerce.units u on u.id = l.unit_id
       left join commerce.lesson_progress lp on lp.lesson_id = l.id and lp.user_id = $1
      where l.is_published and s.is_published
      order by s.sort_order asc, u.sort_order asc, l.sort_order asc`,
    [user.id],
  );

  const bySubject = rows.reduce<Record<string, { name: string; accent: string; items: typeof rows }>>((acc, row) => {
    acc[row.subject_id] ??= { name: row.subject_name, accent: row.accent, items: [] };
    acc[row.subject_id].items.push(row);
    return acc;
  }, {});

  const groups = Object.values(bySubject);

  return (
    <div className="mx-auto max-w-[1160px]">
      <PageHeader
        eyebrow="استوديو المحاضرات"
        title="المحاضرات"
        description="كل محاضرة تُفتح من حيث توقفت، ومعها ملاحظاتك."
      />

      {groups.length === 0 ? (
        <div className="mt-10">
          <EmptyState title="لا توجد محاضرات بعد" body="لا توجد محاضرات منشورة بعد. ستظهر هنا بمجرد إتاحتها." />
        </div>
      ) : (
        <div className="mt-8 space-y-12">
          {groups.map((group) => (
            <section key={group.name}>
              <div className="flex items-center gap-3 pb-3">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: group.accent }} />
                <h2 className="font-display text-[16.5px] font-medium text-ivory dark:text-ivory">{group.name}</h2>
                <span className="num text-[11px] text-muted">{group.items.length} محاضرة</span>
              </div>
              <ul className="mt-2 space-y-1">
                {group.items.map((l) => (
                  <li key={l.lesson_id}>
                    <Link href={`/videos/${l.lesson_id}`} className="group flex items-center gap-4 py-4">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-tint/10 text-ivory/60 transition-colors group-hover:border-lime group-hover:text-lime-deep dark:border-ivory/15 dark:text-ivory/55">
                        <PlayCircle className="h-[17px] w-[17px]" strokeWidth={1.6} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] text-ivory group-hover:text-lime-deep dark:text-ivory group-hover:text-lime-ink">{l.title}</span>
                        <span className="num mt-1 block text-[10.5px] text-muted">
                          {l.unit_title ? `${l.unit_title} · ` : ''}
                          {l.completed_at ? 'مكتملة' : l.position_seconds ? 'قيد المتابعة' : 'لم تبدأ'}
                          {l.duration_seconds ? ` · ${formatDuration(l.duration_seconds)}` : ''}
                        </span>
                      </span>
                      <ArrowLeft className="h-3.5 w-3.5 text-ivory/20 transition-transform group-hover:-translate-x-0.5 dark:text-ivory/20" strokeWidth={1.8} />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
