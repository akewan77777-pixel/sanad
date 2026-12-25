import { NextResponse } from 'next/server';
import { exec, q } from '../../../../../lib/db';
import { getSessionUser } from '../../../../../lib/session';

export type LessonNote = { at_seconds: number; body: string; updated_at: string };

/** The student's notes, each pinned to the second of the lecture it was written at. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const { id } = await params;
  const rows = await q<LessonNote>(
    `select at_seconds, body, updated_at::text as updated_at from commerce.lesson_notes
      where user_id = $1 and lesson_id = $2 order by at_seconds asc`,
    [user.id, id],
  );
  return NextResponse.json({ notes: rows });
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const { id } = await params;
  const body = (await req.json().catch(() => ({}))) as { atSeconds?: number; body?: string };
  const at = Math.max(0, Math.min(60 * 60 * 12, Math.round(Number(body.atSeconds ?? 0) || 0)));
  const text = String(body.body ?? '').slice(0, 2000).trim();

  if (!text) {
    await exec(`delete from commerce.lesson_notes where user_id = $1 and lesson_id = $2 and at_seconds = $3`, [user.id, id, at]);
    return NextResponse.json({ ok: true, at_seconds: at, body: null });
  }

  await exec(
    `insert into commerce.lesson_notes (user_id, lesson_id, at_seconds, body, updated_at)
     values ($1,$2,$3,$4,now())
     on conflict (user_id, lesson_id, at_seconds) do update set body = excluded.body, updated_at = now()`,
    [user.id, id, at, text],
  );
  return NextResponse.json({ ok: true, at_seconds: at, body: text });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const { id } = await params;
  const at = Math.max(0, Math.round(Number(new URL(req.url).searchParams.get('at') ?? 0) || 0));
  await exec(`delete from commerce.lesson_notes where user_id = $1 and lesson_id = $2 and at_seconds = $3`, [user.id, id, at]);
  return NextResponse.json({ ok: true });
}
