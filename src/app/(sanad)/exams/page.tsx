import { requireUser } from '../../../lib/session';
import { q } from '../../../lib/db';
import { SanadNav } from '../../../components/sanad-nav';
import { SanadHeader } from '../../../components/sanad-header';
import { Empty, Screen } from '../../../components/sanad/ui';
import { SanadExams, type Group } from '../../../components/sanad/exams';

export const dynamic = 'force-dynamic';

/* الاختبارات — presentation only. The same single query, the same grouping by
   subject in curriculum order, the same fields per exam (questions, duration,
   attempts, best percent, an attempt in progress), and the same admin link. */
export default async function ExamsPage() {
  const user = await requireUser();
  const rows = await q<{
    subject_id: string; subject_name: string; subject_slug: string; accent: string | null;
    exam_id: string | null; title: string | null; kind: string | null; duration_minutes: number | null;
    questions: string | null; attempts: string | null; best: string | null; in_progress: string | null;
  }>(
    `select s.id as subject_id, s.name_ar as subject_name, s.slug as subject_slug, s.accent,
            e.id as exam_id, e.title, e.kind, e.duration_minutes,
            (select count(*) from commerce.questions q where q.exam_id = e.id)::text as questions,
            (select count(*) from commerce.attempts a where a.exam_id = e.id and a.user_id = $1 and a.status <> 'in_progress')::text as attempts,
            (select round(max(a.score / nullif(a.max_score,0) * 100)) from commerce.attempts a where a.exam_id = e.id and a.user_id = $1 and a.max_score > 0)::text as best,
            (select count(*) from commerce.attempts a where a.exam_id = e.id and a.user_id = $1 and a.status = 'in_progress'
               and (e.duration_minutes is null or a.started_at + (e.duration_minutes * interval '1 minute') > now()))::text as in_progress
       from commerce.subjects s
       left join commerce.exams e
              on e.subject_id = s.id
             and e.is_published
             and (e.publish_at is null or e.publish_at <= now())
      where s.is_published
      order by s.sort_order asc, e.created_at desc`,
    [user.id],
  );

  const groups: Group[] = [];
  const index = new Map<string, Group>();
  for (const row of rows) {
    let group = index.get(row.subject_id);
    if (!group) {
      group = { id: row.subject_id, name: row.subject_name, slug: row.subject_slug, accent: row.accent, exams: [] };
      index.set(row.subject_id, group);
      groups.push(group);
    }
    if (!row.exam_id) continue;
    group.exams.push({
      id: row.exam_id,
      title: row.title ?? '',
      kind: row.kind ?? 'mcq',
      duration_minutes: row.duration_minutes,
      questions: row.questions ?? '0',
      attempts: row.attempts ?? '0',
      best: row.best,
      in_progress: row.in_progress ?? '0',
    });
  }

  const totalExams = groups.reduce((n, g) => n + g.exams.length, 0);
  const line = totalExams === 0
    ? 'مفيش اختبارات لسه'
    : `${new Intl.NumberFormat('ar-EG').format(totalExams)} اختبار متاح`;

  return (
    <div data-palette="blue" className="sanad-page min-h-dvh" style={{ background: 'var(--ground)' }}>
      <Screen>
        <div className="ref-rise"><SanadHeader line={line} /></div>

        <div className="ref-rise ref-rise-2 flex items-baseline justify-between" style={{ marginTop: 'var(--sp-5)' }}>
          <h1 className="type-heading" style={{ color: '#FFFFFF' }}>الاختبارات</h1>
          <span className="type-micro" style={{ color: 'hsl(var(--muted-foreground))' }}>{totalExams === 0 ? '٠' : `${totalExams}`}</span>
        </div>

        {totalExams === 0 ? (
          <div className="ref-rise ref-rise-3" style={{ marginTop: 'var(--sp-4)' }}>
            <Empty title="مفيش اختبارات لسه" body="الاختبارات بتتفتح من الإدارة، وأول ما تتنشر هتلاقيها هنا بالمادة." />
          </div>
        ) : (
          <SanadExams groups={groups} isAdmin={user.role === 'admin'} />
        )}

        <SanadNav active="الاختبارات" />
      </Screen>
    </div>
  );
}
