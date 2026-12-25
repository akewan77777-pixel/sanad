import { NextResponse } from 'next/server';
import { getSessionUser } from '../../../lib/session';

export const dynamic = 'force-dynamic';

/** Tiny session probe so the login page itself can stay static. */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ signedIn: false }, { headers: { 'cache-control': 'no-store' } });
  return NextResponse.json(
    { signedIn: true, role: user.role },
    { headers: { 'cache-control': 'no-store' } },
  );
}
