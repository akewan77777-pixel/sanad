import { NextResponse } from 'next/server';
import { getSessionUser } from '../../../../lib/session';
import { q } from '../../../../lib/db';
import { ensureAiTable } from '../../../../lib/ai';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  await ensureAiTable();
  const rows = await q<{ id: string; role: string; content: string; created_at: string }>(
    `select id, role, content, created_at::text as created_at
       from commerce.ai_messages where user_id = $1 order by created_at asc limit 200`,
    [user.id],
  );
  return NextResponse.json({ messages: rows });
}

export async function DELETE() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  await ensureAiTable();
  await q(`delete from commerce.ai_messages where user_id = $1`, [user.id]);
  return NextResponse.json({ ok: true });
}
