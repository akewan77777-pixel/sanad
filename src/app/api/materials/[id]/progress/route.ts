import { NextResponse } from 'next/server';
import { exec } from '../../../../../lib/db';
import { getSessionUser } from '../../../../../lib/session';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const { id } = await params;
  const body = (await req.json().catch(() => ({}))) as { page?: number };
  const page = Math.max(1, Number(body.page ?? 1) || 1);
  await exec(
    `insert into commerce.material_views (user_id, material_id, last_page, updated_at)
     values ($1,$2,$3,now())
     on conflict (user_id, material_id) do update set last_page = excluded.last_page, updated_at = now()`,
    [user.id, id, page],
  );
  return NextResponse.json({ ok: true });
}
