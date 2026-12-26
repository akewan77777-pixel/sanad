import { NextResponse } from 'next/server';
import { exec, one } from '../../../../lib/db';
import { getSessionUser } from '../../../../lib/session';

/**
 * Tells the student's mascot whether the answer they just saved was right.
 * Returns a boolean only — never the correct option.
 */

const STOP = new Set(['من','في','على','عن','ان','أن','ال','هو','هي','ما','لا','مع','او','أو','ثم','قد','كل','بعد','قبل','حتى','الى','إلى','هذا','هذه','ذلك','تلك','كان','كانت','يكون']);

function fold(v: string): string {
  return v
    .normalize('NFKC')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N} ]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function words(v: string): string[] {
  return fold(v).split(' ').filter((w) => w.length >= 3 && !STOP.has(w));
}

/** The answer counts when the student's words carry the model's meaning, not when the string matches. */
function matchesModel(student: string, model: string): boolean {
  const a = fold(student);
  const b = fold(model);
  if (!a || !b) return false;
  if (a.includes(b) || b.includes(a)) return true;
  const need = words(model);
  if (!need.length) return false;
  const has = new Set(words(student));
  const hit = need.filter((w) => has.has(w) || [...has].some((h) => h.startsWith(w) || w.startsWith(h))).length;
  return hit / need.length >= 0.6;
}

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
       from commerce.attempts a join commerce.exams e on e.id = a.exam_id
      where a.id = $1 and a.user_id = $2`,
    [attemptId, user.id],
  );
  if (!attempt || attempt.status !== 'in_progress') return NextResponse.json({ correct: null }, { status: 200 });
  if (attempt.expired) return NextResponse.json({ error: 'time_up' }, { status: 409 });

  const question = await one<{ kind: string }>(
    `select kind from commerce.questions where id = $1 and exam_id = $2`,
    [questionId, attempt.exam_id],
  );
  if (!question || question.kind === 'essay') return NextResponse.json({ correct: null });

  // the answer can ride along with the check, so one tap stays one request
  const carriesOption = typeof body.optionId === 'string' && Boolean(body.optionId);
  const carriesBool = typeof body.boolAnswer === 'boolean';
  if (carriesOption || carriesBool) {
    await exec(
      `insert into commerce.answers (attempt_id, question_id, option_id, bool_answer, updated_at)
       values ($1,$2,$3,$4, now())
       on conflict (attempt_id, question_id) do update set
         option_id = excluded.option_id, bool_answer = excluded.bool_answer, updated_at = now()`,
      [attemptId, questionId, question.kind === 'mcq' ? String(body.optionId ?? '') || null : null, question.kind === 'true_false' && carriesBool ? body.boolAnswer : null],
    );
  }

  const answer = await one<{ option_id: string | null; bool_answer: boolean | null; essay_text: string | null }>(
    `select option_id, bool_answer, essay_text from commerce.answers where attempt_id = $1 and question_id = $2`,
    [attemptId, questionId],
  );
  if (!answer) return NextResponse.json({ correct: null });

  if (question.kind === 'mcq') {
    if (!answer.option_id) return NextResponse.json({ correct: null });
    const option = await one<{ is_correct: boolean }>(
      `select is_correct from commerce.question_options where id = $1 and question_id = $2`,
      [answer.option_id, questionId],
    );
    return NextResponse.json({ correct: option?.is_correct ?? null });
  }

  if (question.kind === 'true_false') {
    if (answer.bool_answer === null) return NextResponse.json({ correct: null });
    const correct = await one<{ label: string }>(
      `select label from commerce.question_options where question_id = $1 and is_correct = true limit 1`,
      [questionId],
    );
    if (!correct) return NextResponse.json({ correct: null });
    return NextResponse.json({ correct: (correct.label === 'true') === answer.bool_answer });
  }

  if (question.kind === 'qa') {
    const key = await one<{ model_answer: string | null }>(
      `select model_answer from commerce.questions where id = $1`,
      [questionId],
    );
    const model = key?.model_answer?.trim() ?? '';
    const typed = String(body.essayText ?? answer.essay_text ?? '').trim();
    if (!model || !typed) return NextResponse.json({ correct: null, model });
    return NextResponse.json({ correct: matchesModel(typed, model), model });
  }

  return NextResponse.json({ correct: null });
}
