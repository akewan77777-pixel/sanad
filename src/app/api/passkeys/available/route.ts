import { NextResponse } from 'next/server';
import { one } from '../../../../lib/db';
import { normalizePhone } from '../../../../lib/auth';

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { phone?: string };
  const phone = normalizePhone(String(body.phone ?? ''));
  if (!phone) return NextResponse.json({ available: false });
  const row = await one<{ n: string }>(
    `select count(*)::text as n from commerce.passkeys p join commerce.users u on u.id = p.user_id
      where u.phone = $1 and p.revoked_at is null`,
    [phone],
  );
  return NextResponse.json({ available: Number(row?.n ?? 0) > 0 });
}
