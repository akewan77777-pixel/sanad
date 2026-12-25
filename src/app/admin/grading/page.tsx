import { q } from '../../../lib/db';
import { requirePerm } from '../../../lib/session';
import { AdminHeading } from '../../../components/admin-ui';
import { GradingDesk, type PendingItem } from '../../../components/admin/grading-desk';
import { formatDateTime } from '../../../lib/format';

export const dynamic = 'force-dynamic';

/** طابور التصحيح: كل مقالي مستني درجة، الأقدم الأول. */
export default async function GradingPage() {
  await requirePerm('attempts');

  const rows = await q<{
    answer_id: string;
    attempt_id: string;
    exam_id: string;
    prompt: string;
    kind: string;
    points: string;
    essay_text: string | null;
    model_answer: string | null;
    explanation: string | null;
    student: string;
    subject: string;
    exam_title: string;
    submitted_at: string | null;
  }>(
    `select a.id as answer_id, a.attempt_id, t.exam_id, q.prompt, q.kind, q.points::text as points,
            a.essay_text, q.model_answer, q.explanation,
            u.full_name as student, s.name_ar as subject, e.title as exam_title,
            t.submitted_at::text as submitted_at
       from commerce.answers a
       join commerce.questions q on q.id = a.question_id
       join commerce.attempts t on t.id = a.attempt_id
       join commerce.exams e on e.id = t.exam_id
       join commerce.subjects s on s.id = e.subject_id
       join commerce.users u on u.id = t.user_id
      where q.kind in ('essay','explain') and a.points_awarded is null and t.submitted_at is not null
      order by t.submitted_at asc
      limit 200`,
  );

  const items: PendingItem[] = rows.map((r) => ({
    answerId: r.answer_id,
    attemptId: r.attempt_id,
    examId: r.exam_id,
    prompt: r.prompt,
    kind: r.kind,
    maxPoints: Number(r.points),
    answer: r.essay_text ?? '',
    modelAnswer: r.model_answer ?? r.explanation ?? '',
    student: r.student,
    subject: r.subject,
    examTitle: r.exam_title,
    submitted: r.submitted_at ? formatDateTime(r.submitted_at) : '',
  }));

  return (
    <div>
      <AdminHeading
        title="التصحيح"
        subtitle={items.length ? `${items.length} إجابة مقالية مستنية درجة — الأقدم الأول.` : 'مفيش حاجة مستنية تصحيح.'}
      />
      <GradingDesk items={items} />
    </div>
  );
}
