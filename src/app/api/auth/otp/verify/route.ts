import { BRAND } from '@/lib/brand';
import { NextResponse } from 'next/server';
import { exec, one } from '../../../../../lib/db';
import { createSession } from '../../../../../lib/session';
import { logAudit } from '../../../../../lib/audit';
import { notifyOwnerEvent } from '../../../../../lib/notify';
import { isDisposableEmail, normalizeEmail, verifyCode, PER_IP_SIGNUPS_DAY } from '../../../../../lib/email-otp';

/** Step 2: check the code, then sign the student in (creating the account on first use). */
export async function POST(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null;
  const userAgent = req.headers.get('user-agent') ?? undefined;

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'طلب غير صالح' }, { status: 400 });
  }

  const email = normalizeEmail(String(body.email ?? ''));
  const code = String(body.code ?? '').replace(/\D/g, '');
  const remember = Boolean(body.remember);

  if (!email) return NextResponse.json({ error: 'اكتب إيميل صحيح' }, { status: 400 });
  if (isDisposableEmail(email)) {
    return NextResponse.json({ error: 'استخدم إيميلك الحقيقي — الإيميلات المؤقتة مش مقبولة.' }, { status: 400 });
  }
  if (code.length !== 6) return NextResponse.json({ error: 'الكود ٦ أرقام' }, { status: 400 });

  // A new account from this network is capped per day so a script cannot fill
  // the student list with fake signups in one sitting.
  if (ip) {
    const made = await one<{ n: string }>(
      `select count(*)::text as n
         from commerce.users u
         join commerce.email_otps o on lower(o.email) = lower(u.email)
        where o.ip = $1 and u.created_at > now() - interval '24 hours' and u.role = 'student'`,
      [ip],
    );
    if (Number(made?.n ?? 0) >= PER_IP_SIGNUPS_DAY) {
      return NextResponse.json({ error: 'اتعمل حسابات كتير من الشبكة دي النهارده. جرّب بكرة أو من شبكة تانية.' }, { status: 429 });
    }
  }

  const result = await verifyCode(email, code);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 401 });

  const user = await one<{ phone: string | null; role: 'student' | 'admin'; must_change_password: boolean; is_active: boolean; has_password: boolean }>(
    `select phone, role, must_change_password, is_active, (password_hash is not null) as has_password from commerce.users where id = $1`,
    [result.userId],
  );
  if (!user || !user.is_active) return NextResponse.json({ error: 'الحساب موقوف. كلّم الإدارة.' }, { status: 403 });

  await createSession(result.userId, { userAgent, ip: ip ?? undefined, remember });
  await exec(`update commerce.users set last_login_at = now() where id = $1`, [result.userId]);
  await logAudit({
    actorId: result.userId,
    actorPhone: user.phone ?? undefined,
    action: result.created ? 'auth.signup_otp' : 'auth.login_otp',
    entity: 'user',
    entityId: result.userId,
    ip,
  });

  // Open signup means nobody approves a student any more, so this ping is the
  // only thing that tells the owner someone arrived.
  if (result.created) {
    const who = await one<{ full_name: string | null }>(`select full_name from commerce.users where id = $1`, [result.userId]);
    await notifyOwnerEvent('signup', [`<b>${BRAND.name}</b>`, 'طالب جديد سجّل بنفسه', `الاسم: ${who?.full_name ?? 'بدون اسم'}`, `الإيميل: ${email}`].join('\n'));
  }

  return NextResponse.json({
    ok: true,
    redirect: user.role === 'admin' ? '/admin' : '/home',
    mustChangePassword: user.must_change_password,
    // email accounts start with no password: the screen asks for one right after
    // the first code sign-in so the next login can be email + password
    hasPassword: user.has_password,
    created: result.created,
  });
}
