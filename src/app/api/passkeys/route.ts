import { NextResponse } from 'next/server';
import { getSessionUser } from '../../../lib/session';
import { activePasskeys } from '../../../lib/passkeys';

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const rows = await activePasskeys(user.id);
  return NextResponse.json({ passkeys: rows.map((r) => ({ id: r.id, label: r.label, created_at: r.created_at, last_used_at: r.last_used_at })) });
}
