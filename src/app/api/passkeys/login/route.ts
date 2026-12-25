import { NextResponse } from 'next/server';
import { generateAuthenticationOptions, verifyAuthenticationResponse } from '@simplewebauthn/server';
import { exec, one } from '../../../../lib/db';
import { normalizePhone } from '../../../../lib/auth';
import { createSession } from '../../../../lib/session';
import { passkeyByCredential, rpFromRequest, setChallenge, takeChallenge } from '../../../../lib/passkeys';
import { logAudit } from '../../../../lib/audit';

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { step?: string; phone?: string; response?: unknown };
  const { rpID, origin } = rpFromRequest(req);

  if (body.step === 'options') {
    const phone = normalizePhone(String(body.phone ?? ''));
    if (!phone) return NextResponse.json({ error: 'اكتب رقم الموبايل الأول.' }, { status: 400 });
    const creds = await one<{ ids: string[] }>(
      `select coalesce(array_agg(p.credential_id), '{}') as ids
         from commerce.passkeys p join commerce.users u on u.id = p.user_id
        where u.phone = $1 and p.revoked_at is null`,
      [phone],
    );
    if (!creds || creds.ids.length === 0) {
      return NextResponse.json({ error: 'مفيش بصمة مفعّلة على الرقم ده. سجّل الدخول بكلمة المرور وفعّلها من حسابك.' }, { status: 404 });
    }
    const options = await generateAuthenticationOptions({
      rpID,
      allowCredentials: creds.ids.map((id) => ({ id })),
      userVerification: 'required',
    });
    await setChallenge(options.challenge);
    return NextResponse.json(options);
  }

  const expectedChallenge = await takeChallenge();
  if (!expectedChallenge) return NextResponse.json({ error: 'انتهت صلاحية الطلب، جرّب تاني.' }, { status: 400 });
  const assertion = body.response as { id?: string } | undefined;
  const credentialId = assertion?.id ?? '';
  const stored = credentialId ? await passkeyByCredential(credentialId) : null;
  if (!stored) return NextResponse.json({ error: 'البصمة دي مش متسجلة.' }, { status: 400 });

  try {
    const result = await verifyAuthenticationResponse({
      response: body.response as never,
      expectedChallenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      credential: {
        id: stored.credential_id,
        publicKey: new Uint8Array(Buffer.from(stored.public_key, 'base64url')),
        counter: Number(stored.sign_count),
        transports: (stored.transports ?? '')
          .split(',')
          .map((t) => t.trim())
          .filter((t) => ['usb', 'nfc', 'ble', 'internal', 'hybrid'].includes(t)) as never,
      },
      requireUserVerification: true,
    });
    if (!result.verified) return NextResponse.json({ error: 'مش قادرين نأكد البصمة.' }, { status: 400 });
    const user = await one<{ id: string; role: 'student' | 'admin'; is_active: boolean }>(
      `select id, role, is_active from commerce.users where id = $1 limit 1`,
      [stored.user_id],
    );
    if (!user || !user.is_active) return NextResponse.json({ error: 'الحساب موقوف.' }, { status: 403 });
    await exec(`update commerce.passkeys set sign_count = $2, last_used_at = now() where id = $1`, [stored.id, result.authenticationInfo.newCounter]);
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null;
    await createSession(user.id, { userAgent: req.headers.get('user-agent') ?? undefined, ip: ip ?? undefined, remember: true });
    await logAudit({ actorId: user.id, action: 'auth.passkey_login', entity: 'user', entityId: user.id });
    return NextResponse.json({ ok: true, role: user.role });
  } catch {
    return NextResponse.json({ error: 'البصمة ما اتحققتش. جرّب تاني أو ادخل بكلمة المرور.' }, { status: 400 });
  }
}
