import { NextResponse } from 'next/server';
import { verifyRegistrationResponse } from '@simplewebauthn/server';
import { exec } from '../../../../lib/db';
import { getSessionUser } from '../../../../lib/session';
import { rpFromRequest, takeChallenge } from '../../../../lib/passkeys';
import { logAudit } from '../../../../lib/audit';

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'لازم تسجّل الدخول الأول.' }, { status: 401 });
  const expectedChallenge = await takeChallenge();
  if (!expectedChallenge) return NextResponse.json({ error: 'انتهت صلاحية الطلب، جرّب تاني.' }, { status: 400 });
  const { rpID, origin } = rpFromRequest(req);
  const body = (await req.json().catch(() => ({}))) as { response?: unknown; label?: string };
  try {
    const result = await verifyRegistrationResponse({
      response: body.response as never,
      expectedChallenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      requireUserVerification: true,
    });
    if (!result.verified || !result.registrationInfo) {
      return NextResponse.json({ error: 'مش قادرين نأكد البصمة على الجهاز ده.' }, { status: 400 });
    }
    const { credential } = result.registrationInfo;
    await exec(
      `insert into commerce.passkeys (user_id, credential_id, public_key, label, sign_count, transports)
       values ($1,$2,$3,$4,$5,$6)
       on conflict (credential_id) do nothing`,
      [user.id, credential.id, Buffer.from(credential.publicKey).toString('base64url'), (body.label || 'جهاز').slice(0, 60), credential.counter, credential.transports?.join(',') ?? null],
    );
    await logAudit({ actorId: user.id, actorPhone: user.phone, action: 'auth.passkey_added', entity: 'user', entityId: user.id });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'تعذّر تفعيل البصمة. جرّب تاني أو استخدم كلمة المرور.' }, { status: 400 });
  }
}
