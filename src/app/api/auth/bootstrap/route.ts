import { NextResponse } from 'next/server';
import { exec, one } from '../../../../lib/db';
import { hashPassword, normalizePhone } from '../../../../lib/auth';
import { createSession } from '../../../../lib/session';
import { logAudit } from '../../../../lib/audit';
import { needsFirstOwner } from '../../../../lib/bootstrap';

/**
 * Creates the owner of an empty install.
 *
 * The guard is the whole security story: this only runs while the database has
 * zero admins, and it is checked again inside the insert's transaction, so the
 * endpoint cannot be used to mint a second owner once the first one exists.
 */
export async function POST(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null;
  const userAgent = req.headers.get('user-agent') ?? undefined;

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'طلب غير صالح' }, { status: 400 });
  }

  const name = String(body.full_name ?? '').trim();
  const identifier = String(body.identifier ?? '').trim();
  const password = String(body.password ?? '');
  const byEmail = identifier.includes('@');
  const phone = byEmail ? null : normalizePhone(identifier);

  if (name.length < 3) return NextResponse.json({ error: 'اكتب اسمك بالكامل' }, { status: 400 });
  if (!identifier || (!byEmail && phone!.length < 10)) {
    return NextResponse.json({ error: 'اكتب إيميل صحيح أو رقم موبايل' }, { status: 400 });
  }
  if (password.length < 8) {
    return NextResponse.json({ error: 'كلمة المرور ٨ حروف على الأقل' }, { status: 400 });
  }

  if (!(await needsFirstOwner())) {
    return NextResponse.json({ error: 'فيه أدمن بالفعل. سجّل دخولك من الصفحة الرئيسية.' }, { status: 409 });
  }

  const hash = await hashPassword(password);
  const row = await one<{ id: string }>(
    `insert into commerce.users (full_name, email, phone, role, admin_scope, password_hash,
       is_active, must_change_password, is_test, email_verified_at)
     select $1, $2, $3, 'admin', 'owner', $4, true, false, false, case when $2::text is null then null else now() end
     where not exists (select 1 from commerce.users where role = 'admin')
     returning id`,
    [name, byEmail ? identifier : null, phone, hash],
  ).catch(() => null);

  if (!row?.id) {
    return NextResponse.json({ error: 'فيه أدمن بالفعل. سجّل دخولك من الصفحة الرئيسية.' }, { status: 409 });
  }

  await createSession(row.id, { userAgent, ip: ip ?? undefined, remember: true });
  await logAudit({
    actorId: row.id,
    actorPhone: phone ?? null,
    action: 'bootstrap_owner',
    entity: 'user',
    entityId: row.id,
    meta: { byEmail },
  }).catch(() => null);
  await exec(`update commerce.users set last_login_at = now() where id = $1`, [row.id]).catch(() => null);

  return NextResponse.json({ ok: true, next: '/admin' });
}
