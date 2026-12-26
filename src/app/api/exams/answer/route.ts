import { NextResponse } from 'next/server';
import { exec, one } from '../../../../lib/db';
import { getSessionUser } from '../../../../lib/session';
import { questionInAttempt } from '../../../../lib/exam-sampling';

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const attemptId = String(body.attemptId ?? '');
  const questionId = String(body.questionId ?? '');
  if (!attemptId || !questionId) return NextResponse.json({ error: 'bad request' }, { status: 400 });

  const attempt = await one<{ id: string; exam_id: string; status: string; expired: boolean }>(
    `select a.id, a.exam_id, a.status,
            (e.duration_minutes is not null
             and a.started_at + (e.duration_minutes * interval '1 minute') + interval '2 minutes' < now()) as expired
       from commerce.attempts a
       join commerce.exams e on e.id = a.exam_id
      where a.id = $1 and a.user_id = $2`,
    [attemptId, user.id],
  );
  if (!attempt || attempt.status !== 'in_progress') return NextResponse.json({ error: 'attempt closed' }, { status: 409 });
  // The countdown is drawn in the browser; the clock that counts is this one.
  if (attempt.expired) return NextResponse.json({ error: 'time_up' }, { status: 409 });

  const question = await one<{ id: string; kind: string }>(
    `select id, kind from commerce.questions where id = $1 and exam_id = $2`,
    [questionId, attempt.exam_id],
  );
  if (!question) return NextResponse.json({ error: 'question not found' }, { status: 404 });
  // when the exam draws a subset, a question outside the draw is not answerable
  if (!(await questionInAttempt(attemptId, attempt.exam_id, questionId))) {
    return NextResponse.json({ error: 'question not found' }, { status: 404 });
  }

  const optionId = body.optionId ? String(body.optionId) : null;
  const boolAnswer = typeof body.boolAnswer === 'boolean' ? body.boolAnswer : null;
  const essayText = typeof body.essayText === 'string' ? body.essayText.slice(0, 20000) : null;

  await exec(
    `insert into commerce.answers (attempt_id, question_id, option_id, bool_answer, essay_text, updated_at)
     values ($1,$2,$3,$4,$5, now())
     on conflict (attempt_id, question_id) do update set
       option_id = excluded.option_id,
       bool_answer = excluded.bool_answer,
       essay_text = excluded.essay_text,
       updated_at = now()`,
    [attemptId, questionId, question.kind === 'mcq' ? optionId : null, question.kind === 'true_false' ? boolAnswer : null, (question.kind === 'essay' || question.kind === 'qa') ? essayText : null],
  );

  return NextResponse.json({ ok: true });
}
