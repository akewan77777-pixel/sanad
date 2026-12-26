import { requireUser } from '../../../lib/session';
import { q } from '../../../lib/db';
import { formatDuration } from '../../../lib/format';
import { SanadNav } from '../../../components/sanad-nav';
import { SanadHeader } from '../../../components/sanad-header';
import { Empty, ListCard, Obj, Row, Screen } from '../../../components/sanad/ui';

export const dynamic = 'force-dynamic';

/* المحاضرات — presentation only. One query, the same one: published lessons of
   published subjects with this student's own progress, grouped by subject in the
   order the curriculum sets. */
export default async function VideosPage() {
  const user = await requireUser();
  const rows = await q<{
    subject_id: string; subject_name: string; accent: string; lesson_id: string; title: string;
    duration_seconds: number | null; completed_at: string | null; position_seconds: number | null; unit_title: string | null;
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
  const doneCount = rows.filter((r) => r.completed_at).length;

  const line = rows.length === 0
    ? 'مفيش محاضرات لسه'
    : `${new Intl.NumberFormat('ar-EG').format(rows.length)} محاضرة · خلصت ${new Intl.NumberFormat('ar-EG').format(doneCount)}`;

  return (
    <div data-palette="blue" className="sanad-page min-h-dvh" style={{ background: 'var(--ground)' }}>
      <Screen>
        <div className="ref-rise"><SanadHeader line={line} /></div>

        <div className="ref-rise ref-rise-2 flex items-baseline justify-between" style={{ marginTop: 'var(--sp-5)' }}>
          <h1 className="type-heading" style={{ color: '#FFFFFF' }}>المحاضرات</h1>
          <span className="type-micro" style={{ color: 'hsl(var(--muted-foreground))' }}>{rows.length === 0 ? '٠' : `${rows.length}`}</span>
        </div>

        {groups.length === 0 ? (
          <div className="ref-rise ref-rise-3" style={{ marginTop: 'var(--sp-4)' }}>
            <Empty title="مفيش محاضرات لسه" body="أول ما تنزل محاضرة في أي مادة، هتلاقيها هنا." />
          </div>
        ) : (
          groups.map((g, gi) => (
            <section key={g.name} className="ref-rise" style={{ marginTop: gi === 0 ? 'var(--sp-4)' : 'var(--section-gap)' }}>
              <div className="flex items-center" style={{ gap: 'var(--sp-2)' }}>
                <h2 className="type-heading" style={{ color: '#FFFFFF' }}>{g.name}</h2>
                <span className="type-micro" style={{ color: 'hsl(var(--muted-foreground))' }}>
                  {new Intl.NumberFormat('ar-EG').format(g.items.length)}
                </span>
              </div>
              <div style={{ marginTop: 'var(--sp-3)' }}>
                <ListCard>
                  {g.items.map((l, i) => (
                    <Row key={l.lesson_id} first={i === 0} href={`/videos/${l.lesson_id}`}
                      icon={<Obj name="play_button" size="var(--row-obj)" />}
                      title={l.title}
                      meta={[
                        l.unit_title,
                        l.duration_seconds ? formatDuration(l.duration_seconds) : null,
                        l.completed_at ? 'خلصتها' : l.position_seconds ? 'وقفت في النص' : null,
                      ].filter(Boolean).join(' · ') || 'لسه ما اتفرجتش عليها'}
                      trailing={l.completed_at
                        ? <span className="type-micro shrink-0 rounded-[var(--r-pill)]" style={{ padding: 'var(--sp-1) var(--sp-3)', background: 'rgba(63,209,107,.14)', color: '#7BE39B' }}>خلصت</span>
                        : l.position_seconds
                          ? <span className="type-micro shrink-0 rounded-[var(--r-pill)]" style={{ padding: 'var(--sp-1) var(--sp-3)', background: 'rgba(245,179,42,.16)', color: '#F5C462' }}>كمّل</span>
                          : <span className="type-micro shrink-0 rounded-[var(--r-pill)]" style={{ padding: 'var(--sp-1) var(--sp-3)', background: 'hsl(var(--accent))', color: '#FFFFFF' }}>شوف</span>} />
                  ))}
                </ListCard>
              </div>
            </section>
          ))
        )}

        <SanadNav active="الرئيسية" />
      </Screen>
    </div>
  );
}
