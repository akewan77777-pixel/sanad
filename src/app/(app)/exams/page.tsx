import { requireUser } from '../../../lib/session';
import { q } from '../../../lib/db';
import { PageHeader } from '../../../components/page-header';
import { EmptyState } from '../../../components/ui';
import { ExamsBySubject, type SubjectGroup } from '../../../components/exams-by-subject';

export const dynamic = 'force-dynamic';

export default async function ExamsPage() {
  const user = await requireUser();
  const rows = await q<{
    subject_id: string;
    subject_name: string;
    subject_slug: string;
    accent: string | null;
    exam_id: string | null;
    title: string | null;
    kind: string | null;
    duration_minutes: number | null;
    questions: string | null;
    attempts: string | null;
    best: string | null;
    in_progress: string | null;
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

  const groups: SubjectGroup[] = [];
  const index = new Map<string, SubjectGroup>();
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

  const totalExams = groups.reduce((sum, g) => sum + g.exams.length, 0);

  return (
    <div className="mx-auto max-w-[1160px]">
      <PageHeader eyebrow="ساحة الاختبارات" title="الاختبارات" description="كل المواد اللي بتدرسها، وكل مادة ليها اختباراتها. الأنواع: اختيار من متعدد، صح وخطأ، وأسئلة مقالية بتصحيح الإدارة." />

      {totalExams === 0 ? (
        <div className="mt-10">
          <EmptyState title="لا توجد اختبارات بعد" body="لا توجد اختبارات منشورة بعد. ستظهر هنا بمجرد إتاحتها." />
        </div>
      ) : (
        <ExamsBySubject groups={groups} isAdmin={user.role === 'admin'} />
      )}
    </div>
  );
}
