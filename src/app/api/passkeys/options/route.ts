import { BRAND } from '@/lib/brand';
import { NextResponse } from 'next/server';
import { generateRegistrationOptions } from '@simplewebauthn/server';
import { getSessionUser } from '../../../../lib/session';
import { activePasskeys, rpFromRequest, setChallenge } from '../../../../lib/passkeys';

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'لازم تسجّل الدخول الأول.' }, { status: 401 });
  const { rpID } = rpFromRequest(req);
  const existing = await activePasskeys(user.id);
  const options = await generateRegistrationOptions({
    rpName: BRAND.name,
    rpID,
    userID: new TextEncoder().encode(user.id),
    userName: user.phone ?? user.email ?? user.id,
    userDisplayName: user.full_name,
    attestationType: 'none',
    excludeCredentials: existing.map((c) => {
      const allowed = ['usb', 'nfc', 'ble', 'internal', 'hybrid'];
      const transports = (c.transports ?? '')
        .split(',')
        .map((t) => t.trim())
        .filter((t) => allowed.includes(t));
      return { id: c.credential_id, transports: transports.length ? (transports as never) : undefined };
    }),
    authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred' },
  });
  await setChallenge(options.challenge);
  return NextResponse.json(options);
}
