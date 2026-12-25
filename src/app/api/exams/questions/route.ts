import { NextResponse } from 'next/server';
import { one, q } from '../../../../lib/db';
import { getSessionUser } from '../../../../lib/session';
import { questionsPerAttempt, attemptQuestionIds } from '../../../../lib/exam-sampling';

/**
 * One page of an attempt's questions. The exam page used to ship all of them
 * (814 questions, 700 KB of HTML); now it ships the first page and this route
 * serves the rest as the student moves.
 */
export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const url = new URL(req.url);
  const attemptId = String(url.searchParams.get('attemptId') ?? '');
  const page = Math.max(0, Number(url.searchParams.get('page') ?? 0) || 0);
  const size = Math.min(50, Math.max(5, Number(url.searchParams.get('size') ?? 25) || 25));
  if (!attemptId) return NextResponse.json({ error: 'bad request' }, { status: 400 });

  const attempt = await one<{ id: string; exam_id: string; status: string; shuffle_questions: boolean }>(
    `select a.id, a.exam_id, a.status, e.shuffle_questions
       from commerce.attempts a join commerce.exams e on e.id = a.exam_id
      where a.id = $1 and a.user_id = $2`,
    [attemptId, user.id],
  );
  if (!attempt) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  if (attempt.status !== 'in_progress') return NextResponse.json({ error: 'attempt closed' }, { status: 409 });

  const perAttempt = await questionsPerAttempt(attempt.exam_id);
  const drawn = await attemptQuestionIds(attemptId, attempt.exam_id, perAttempt);
  const total = await one<{ n: string }>(
    `select count(*)::text as n from commerce.questions q where q.exam_id = $1 and ($2::uuid[] is null or q.id = any($2::uuid[]))`,
    [attempt.exam_id, drawn],
  );
  const questions = await q<{ id: string; kind: string; prompt: string; points: string; options: { id: string; label: string }[] | null }>(
    `select q.id, q.kind, q.prompt, q.points::text as points,
            (select json_agg(json_build_object('id', o.id, 'label', o.label) order by o.sort_order asc)
               from commerce.question_options o where o.question_id = q.id) as options
       from commerce.questions q
      where q.exam_id = $1 and ($6::uuid[] is null or q.id = any($6::uuid[]))
      order by case when $2 then md5($3::text || q.id::text) end, q.sort_order asc, q.created_at asc
      limit $4 offset $5`,
    [attempt.exam_id, attempt.shuffle_questions, attemptId, size, page * size, drawn],
  );

  const answered = await q<{ question_id: string }>(
    `select question_id from commerce.answers where attempt_id = $1`,
    [attemptId],
  );

  return NextResponse.json({
    total: Number(total?.n ?? 0),
    page,
    size,
    answeredIds: answered.map((a) => a.question_id),
    questions: questions.map((qq) => ({
      id: qq.id,
      kind: qq.kind,
      prompt: qq.prompt,
      points: Number(qq.points),
      options: qq.options ?? [],
    })),
  });
}
