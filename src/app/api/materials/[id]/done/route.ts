import { NextResponse } from 'next/server';
import { exec, one } from '../../../../../lib/db';
import { getSessionUser } from '../../../../../lib/session';

/** «خلصت الملف» — one row per finished summary, used by the per-subject counter. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const { id } = await params;
  const body = (await req.json().catch(() => ({}))) as { done?: boolean };
  const done = body.done !== false;

  if (done) {
    await exec(
      `insert into commerce.material_done (user_id, material_id) values ($1,$2)
       on conflict (user_id, material_id) do nothing`,
      [user.id, id],
    );
  } else {
    await exec(`delete from commerce.material_done where user_id = $1 and material_id = $2`, [user.id, id]);
  }

  const row = await one<{ done: string; total: string }>(
    `select
       (select count(*) from commerce.material_done d join commerce.materials m2 on m2.id = d.material_id
         where d.user_id = $1 and m2.subject_id = (select subject_id from commerce.materials where id = $2))::text as done,
       (select count(*) from commerce.materials m3
         where m3.subject_id = (select subject_id from commerce.materials where id = $2) and m3.is_published)::text as total`,
    [user.id, id],
  );

  return NextResponse.json({ ok: true, done, subjectDone: Number(row?.done ?? 0), subjectTotal: Number(row?.total ?? 0) });
}
