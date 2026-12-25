import { NextResponse } from 'next/server';
import { exec, q } from '../../../../../lib/db';
import { getSessionUser } from '../../../../../lib/session';

/** The paper slips the student pinned to a page of this summary. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const { id } = await params;
  const rows = await q<{ page: number; body: string; updated_at: string }>(
    `select page, body, updated_at::text as updated_at from commerce.page_notes
      where user_id = $1 and material_id = $2 order by page asc`,
    [user.id, id],
  );
  return NextResponse.json({ notes: rows });
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const { id } = await params;
  const body = (await req.json().catch(() => ({}))) as { page?: number; body?: string };
  const page = Math.max(1, Math.min(5000, Number(body.page ?? 1) || 1));
  const text = String(body.body ?? '').slice(0, 2000).trim();

  if (!text) {
    await exec(`delete from commerce.page_notes where user_id = $1 and material_id = $2 and page = $3`, [user.id, id, page]);
    return NextResponse.json({ ok: true, page, body: null });
  }

  await exec(
    `insert into commerce.page_notes (user_id, material_id, page, body, updated_at)
     values ($1,$2,$3,$4,now())
     on conflict (user_id, material_id, page) do update set body = excluded.body, updated_at = now()`,
    [user.id, id, page, text],
  );
  return NextResponse.json({ ok: true, page, body: text });
}
