import { NextResponse } from 'next/server';
import { exec, one } from '../../../../lib/db';
import { getSessionUser } from '../../../../lib/session';
import { logAudit } from '../../../../lib/audit';

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'لازم تسجّل الدخول.' }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { id?: string };
  const id = String(body.id ?? '');
  if (!id) return NextResponse.json({ error: 'البصمة غير موجودة.' }, { status: 400 });
  const row = await one<{ user_id: string }>(`select user_id from commerce.passkeys where id = $1 and revoked_at is null`, [id]);
  if (!row) return NextResponse.json({ error: 'البصمة غير موجودة.' }, { status: 404 });
  const isOwner = row.user_id === user.id;
  if (!isOwner && user.role !== 'admin') return NextResponse.json({ error: 'مش مسموح.' }, { status: 403 });
  await exec(`update commerce.passkeys set revoked_at = now() where id = $1`, [id]);
  await logAudit({ actorId: user.id, actorPhone: user.phone, action: 'auth.passkey_revoked', entity: 'user', entityId: row.user_id });
  return NextResponse.json({ ok: true });
}
