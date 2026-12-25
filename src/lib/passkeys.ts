import { cookies } from 'next/headers';
import { one, q } from './db';

export const CHALLENGE_COOKIE = 'pk_chal';

export function rpFromRequest(req: Request) {
  const host = req.headers.get('host') ?? 'localhost:3000';
  const hostname = host.split(':')[0];
  const proto = host.startsWith('localhost') || host.startsWith('127.') ? 'http' : 'https';
  return { rpID: hostname, origin: `${proto}://${host}` };
}

export async function setChallenge(value: string) {
  const jar = await cookies();
  jar.set(CHALLENGE_COOKIE, value, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/api/passkeys',
    maxAge: 300,
  });
}

export async function takeChallenge(): Promise<string | null> {
  const jar = await cookies();
  const value = jar.get(CHALLENGE_COOKIE)?.value ?? null;
  if (value) jar.delete(CHALLENGE_COOKIE);
  return value;
}

export type PasskeyRow = {
  id: string;
  user_id: string;
  credential_id: string;
  public_key: string;
  label: string;
  sign_count: string;
  transports: string | null;
  created_at: string;
  last_used_at: string | null;
};

export async function activePasskeys(userId: string) {
  return q<PasskeyRow>(
    `select id, user_id, credential_id, public_key, sign_count::text as sign_count, label, transports,
            created_at::text as created_at, last_used_at::text as last_used_at
       from commerce.passkeys where user_id = $1 and revoked_at is null order by created_at desc`,
    [userId],
  );
}

export async function passkeyByCredential(credentialId: string) {
  return one<PasskeyRow>(
    `select id, user_id, credential_id, public_key, sign_count::text as sign_count, label, transports,
            created_at::text as created_at, last_used_at::text as last_used_at
       from commerce.passkeys where credential_id = $1 and revoked_at is null limit 1`,
    [credentialId],
  );
}
