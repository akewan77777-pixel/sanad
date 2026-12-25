import { NextResponse } from 'next/server';
import { exec, one } from '../../../../../lib/db';
import { getSessionUser } from '../../../../../lib/session';
import { hashPassword, verifyPassword } from '../../../../../lib/auth';
import { logAudit } from '../../../../../lib/audit';

/**
 * Email accounts are created by a code and have no password. This is the one
 * place that gives them one: right after the first code sign-in, or later from
 * the account screen. An account that already has a password must prove it
 * before the password can be replaced.
 */
export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'طلب غير صالح' }, { status: 400 });
  }

  const password = String(body.password ?? '');
  const current = String(body.current ?? '');

  if (password.length < 8) {
    return NextResponse.json({ error: 'كلمة المرور ٨ حروف أو أكتر.' }, { status: 400 });
  }
  if (/^\d+$/.test(password)) {
    return NextResponse.json({ error: 'خلي فيها حروف كمان، مش أرقام بس.' }, { status: 400 });
  }

  const row = await one<{ password_hash: string | null }>(`select password_hash from commerce.users where id = $1`, [user.id]);
  if (!row) return NextResponse.json({ error: 'not found' }, { status: 404 });

  if (row.password_hash) {
    if (!current) return NextResponse.json({ error: 'اكتب كلمة المرور الحالية الأول.' }, { status: 400 });
    const ok = await verifyPassword(current, row.password_hash);
    if (!ok) return NextResponse.json({ error: 'كلمة المرور الحالية مش مظبوطة.' }, { status: 401 });
  }

  const hash = await hashPassword(password);
  await exec(`update commerce.users set password_hash = $1, must_change_password = false where id = $2`, [hash, user.id]);
  await logAudit({
    actorId: user.id,
    actorPhone: user.phone ?? undefined,
    action: row.password_hash ? 'auth.password_changed' : 'auth.password_set',
    entity: 'user',
    entityId: user.id,
  });

  return NextResponse.json({ ok: true });
}
