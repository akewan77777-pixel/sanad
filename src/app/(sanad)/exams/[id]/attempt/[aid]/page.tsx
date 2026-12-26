import { notFound, redirect } from 'next/navigation';
import { requireUser } from '../../../../../../lib/session';
import { one, q } from '../../../../../../lib/db';
import { questionsPerAttempt, attemptQuestionIds } from '../../../../../../lib/exam-sampling';
import { ExamRunner } from '../../../../../../components/exam-runner';
import { gradeAttempt } from '../../../../../../lib/exam-service';

export const dynamic = 'force-dynamic';

export default async function AttemptPage({ params }: { params: Promise<{ id: string; aid: string }> }) {
  const { id: examId, aid } = await params;
  const user = await requireUser();

  const attempt = await one<{
    id: string;
    status: string;
    started_at: string;
    duration_minutes: number | null;
    title: string;
    shuffle_questions: boolean;
  }>(
    `select a.id, a.status, a.started_at::text as started_at, e.duration_minutes, e.title, e.shuffle_questions
       from commerce.attempts a join commerce.exams e on e.id = a.exam_id
      where a.id = $1 and a.exam_id = $2 and a.user_id = $3`,
    [aid, examId, user.id],
  );
  if (!attempt) notFound();
  if (attempt.status !== 'in_progress') redirect(`/exams/${examId}/result/${aid}`);

  // the clock ran out while he was away: never auto-submit a blank attempt into a
  // results screen. Answers he did save get graded; a blank one just stops being open.
  const endsAt = attempt.duration_minutes
    ? new Date(attempt.started_at).getTime() + attempt.duration_minutes * 60_000
    : null;
  if (endsAt !== null && endsAt <= Date.now()) {
    const saved = await one<{ n: string }>(`select count(*)::text as n from commerce.answers where attempt_id = $1`, [aid]);
    if (Number(saved?.n ?? 0) > 0) {
      const graded = await gradeAttempt(aid, user);
      if (!('error' in graded)) redirect(`/exams/${examId}/result/${aid}`);
    }
    redirect(`/exams/${examId}?expired=1`);
  }

  // when the exam draws only part of the bank, the attempt's set is fixed here
  const perAttempt = await questionsPerAttempt(examId);
  const drawn = await attemptQuestionIds(aid, examId, perAttempt);

  // the shape of the whole exam is tiny; the text of the questions is pulled page by page
  const index = await q<{ id: string; kind: 'mcq' | 'true_false' | 'essay' }>(
    `select q.id, q.kind
       from commerce.questions q where q.exam_id = $1 and ($4::uuid[] is null or q.id = any($4::uuid[]))
      order by case when $2 then md5($3::text || q.id::text) end, q.sort_order asc, q.created_at asc`,
    [examId, attempt.shuffle_questions, aid, drawn],
  );

  const PAGE = 25;
  const firstPage = await q<{ id: string; kind: 'mcq' | 'true_false' | 'essay'; prompt: string; points: string; options: { id: string; label: string }[] | null }>(
    `select q.id, q.kind, q.prompt, q.points::text as points,
            (select json_agg(json_build_object('id', o.id, 'label', o.label) order by o.sort_order asc)
               from commerce.question_options o where o.question_id = q.id) as options
       from commerce.questions q where q.exam_id = $1 and ($5::uuid[] is null or q.id = any($5::uuid[]))
      order by case when $2 then md5($3::text || q.id::text) end, q.sort_order asc, q.created_at asc
      limit $4`,
    [examId, attempt.shuffle_questions, aid, PAGE, drawn],
  );

  const answers = await q<{ question_id: string; option_id: string | null; bool_answer: boolean | null; essay_text: string | null }>(
    `select question_id, option_id, bool_answer, essay_text from commerce.answers where attempt_id = $1`,
    [aid],
  );

  // a 814-question index of uuids is 40 KB on its own; kinds and answered
  // positions say the same thing in a couple of kilobytes
  const position = new Map(index.map((item, i) => [item.id, i]));
  const answeredPositions = answers.map((row) => position.get(row.question_id)).filter((n): n is number => typeof n === 'number');
  const kinds = index.map((item) => (item.kind === 'mcq' ? 'm' : item.kind === 'true_false' ? 't' : 'e')).join('');

  const deadline = attempt.duration_minutes
    ? new Date(new Date(attempt.started_at).getTime() + attempt.duration_minutes * 60_000).toISOString()
    : null;

  return (
    <ExamRunner
      attemptId={attempt.id}
      examId={examId}
      examTitle={attempt.title}
      deadline={deadline}
      kinds={kinds}
      answeredPositions={answeredPositions}
      firstPage={firstPage.map((qq) => ({ id: qq.id, kind: qq.kind, prompt: qq.prompt, points: Number(qq.points), options: qq.options ?? [] }))}
      pageSize={PAGE}
    />
  );
}
