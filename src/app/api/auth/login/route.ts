import { NextResponse } from 'next/server';
import { exec, one } from '../../../../lib/db';
import { normalizePhone, verifyPassword } from '../../../../lib/auth';
import { createSession } from '../../../../lib/session';
import { logAudit } from '../../../../lib/audit';

type UserRow = {
  id: string;
  phone: string | null;
  full_name: string;
  role: 'student' | 'admin';
  password_hash: string;
  is_active: boolean;
  must_change_password: boolean;
};

export async function POST(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null;
  const userAgent = req.headers.get('user-agent') ?? undefined;

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'طلب غير صالح' }, { status: 400 });
  }

  const role = body.role === 'admin' ? 'admin' : 'student';
  // The identifier is an email for accounts created after the email signup,
  // and a phone number for the older ones. Accept whichever was typed.
  const identifier = String(body.phone ?? body.identifier ?? '').trim();
  const byEmail = identifier.includes('@');
  const phone = byEmail ? null : normalizePhone(identifier);
  const password = String(body.password ?? '');
  const remember = Boolean(body.remember);

  if (!identifier || (!byEmail && !phone) || !password) {
    return NextResponse.json({ error: 'أدخل الإيميل أو رقم الهاتف وكلمة المرور' }, { status: 400 });
  }

  const recent = await one<{ n: string }>(
    `select count(*)::text as n from commerce.login_attempts
      where ok = false and created_at > now() - interval '15 minutes'
        and (phone = $1 or ip = $2)`,
    [identifier, ip],
  );
  if (Number(recent?.n ?? 0) >= 10) {
    return NextResponse.json({ error: 'محاولات دخول كثيرة. انتظر ربع ساعة ثم حاول مرة أخرى.' }, { status: 429 });
  }

  const user = await one<UserRow>(
    byEmail
      ? `select id, phone, full_name, role, password_hash, is_active, must_change_password
           from commerce.users where lower(email) = lower($1) limit 1`
      : `select id, phone, full_name, role, password_hash, is_active, must_change_password
           from commerce.users where phone = $1 limit 1`,
    [byEmail ? identifier : phone],
  );

  // Accounts created through the email signup have no password at all: they
  // sign in with a code. Say that instead of blaming the password.
  if (user && byEmail && !user.password_hash) {
    return NextResponse.json(
      { error: 'ادخل بالكود أول مرة، وبعدها حدد كلمة مرور.', code: 'use_otp' },
      { status: 409 },
    );
  }

  const passwordOk = user ? await verifyPassword(password, user.password_hash) : false;
  const ok = Boolean(user && user.is_active && passwordOk && user.role === role);

  if (!ok || !user) {
    await exec(`insert into commerce.login_attempts (phone, ip, ok) values ($1,$2,false)`, [identifier, ip]);
    await logAudit({ action: 'auth.login_failed', entity: 'user', entityId: identifier, ip, meta: { role } });
    return NextResponse.json({ error: 'الإيميل أو رقم الهاتف أو كلمة المرور غير صحيحة' }, { status: 401 });
  }

  await createSession(user.id, { userAgent, ip: ip ?? undefined, remember });
  await exec(`update commerce.users set last_login_at = now() where id = $1`, [user.id]);
  await exec(`insert into commerce.login_attempts (phone, ip, ok) values ($1,$2,true)`, [phone, ip]);
  await logAudit({ actorId: user.id, actorPhone: user.phone, action: 'auth.login', entity: 'user', entityId: user.id, ip });

  return NextResponse.json({
    ok: true,
    redirect: user.role === 'admin' ? '/admin' : '/home',
    mustChangePassword: user.must_change_password,
  });
}
