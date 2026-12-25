import { NextResponse } from 'next/server';
import { exec } from '../../../lib/db';
import { getSessionUser } from '../../../lib/session';

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'bad request' }, { status: 400 });
  }
  const lessonId = String(body.lessonId ?? '');
  if (!lessonId) return NextResponse.json({ error: 'bad request' }, { status: 400 });
  const position = Math.max(0, Math.min(60 * 60 * 12, Number(body.position ?? 0) || 0));
  const completed = body.completed === true;
  const notes = typeof body.notes === 'string' ? body.notes.slice(0, 8000) : null;
  // real watch time, sent as a delta of seconds actually played (never the seek position)
  const watchedDelta = Math.max(0, Math.min(60 * 60 * 6, Math.round(Number(body.watchedSeconds ?? 0) || 0)));

  await exec(
    `insert into commerce.lesson_progress (user_id, lesson_id, position_seconds, completed_at, notes, watched_seconds, updated_at)
     values ($1, $2, $3, case when $4 then now() else null end, $5, $6, now())
     on conflict (user_id, lesson_id) do update set
       position_seconds = excluded.position_seconds,
       completed_at = coalesce(commerce.lesson_progress.completed_at, excluded.completed_at),
       notes = coalesce(excluded.notes, commerce.lesson_progress.notes),
       watched_seconds = commerce.lesson_progress.watched_seconds + excluded.watched_seconds,
       updated_at = now()`,
    [user.id, lessonId, Math.round(position), completed, notes, watchedDelta],
  );

  return NextResponse.json({ ok: true });
}
