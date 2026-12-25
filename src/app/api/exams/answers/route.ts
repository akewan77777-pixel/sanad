import { NextResponse } from 'next/server';
import { exec, one, q } from '../../../../lib/db';
import { getSessionUser } from '../../../../lib/session';

type Item = { questionId: string; optionId: string | null; boolAnswer: boolean | null; essayText: string | null };

/**
 * Answers arrive in batches: the runner collects what the student picks and
 * flushes it every few hundred milliseconds instead of one request per tap.
 * Same rules as the single-answer route: the attempt has to be open and inside
 * its clock, and a question has to belong to the attempt's exam.
 */
export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const body = (await req.json().catch(() => ({}))) as { attemptId?: string; items?: Item[] };
  const attemptId = String(body.attemptId ?? '');
  const items = Array.isArray(body.items) ? body.items.slice(0, 100) : [];
  if (!attemptId || !items.length) return NextResponse.json({ error: 'bad request' }, { status: 400 });

  const attempt = await one<{ id: string; exam_id: string; status: string; expired: boolean }>(
    `select a.id, a.exam_id, a.status,
            (e.duration_minutes is not null
             and a.started_at + (e.duration_minutes * interval '1 minute') + interval '2 minutes' < now()) as expired
       from commerce.attempts a join commerce.exams e on e.id = a.exam_id
      where a.id = $1 and a.user_id = $2`,
    [attemptId, user.id],
  );
  if (!attempt || attempt.status !== 'in_progress') return NextResponse.json({ error: 'attempt closed' }, { status: 409 });
  if (attempt.expired) return NextResponse.json({ error: 'time_up' }, { status: 409 });

  const ids = items.map((i) => String(i.questionId)).filter(Boolean);
  const known = await one<{ n: string }>(
    `select count(*)::text as n from commerce.questions where exam_id = $1 and id = any($2::uuid[])`,
    [attempt.exam_id, ids],
  );
  if (Number(known?.n ?? 0) !== new Set(ids).size) return NextResponse.json({ error: 'question not found' }, { status: 404 });

  const kinds = new Map<string, string>();
  const found = await q<{ id: string; kind: string }>(
    `select id, kind from commerce.questions where exam_id = $1 and id = any($2::uuid[])`,
    [attempt.exam_id, ids],
  );
  for (const r of found) kinds.set(r.id, r.kind);

  let saved = 0;
  for (const item of items) {
    const kind = kinds.get(String(item.questionId));
    if (!kind) continue;
    await exec(
      `insert into commerce.answers (attempt_id, question_id, option_id, bool_answer, essay_text, updated_at)
       values ($1,$2,$3,$4,$5, now())
       on conflict (attempt_id, question_id) do update set
         option_id = excluded.option_id,
         bool_answer = excluded.bool_answer,
         essay_text = excluded.essay_text,
         updated_at = now()`,
      [
        attemptId,
        item.questionId,
        kind === 'mcq' ? (item.optionId ?? null) : null,
        kind === 'true_false' ? (typeof item.boolAnswer === 'boolean' ? item.boolAnswer : null) : null,
        kind === 'essay' ? String(item.essayText ?? '').slice(0, 20000) : null,
      ],
    );
    saved += 1;
  }

  return NextResponse.json({ ok: true, saved });
}
