import { NextResponse } from 'next/server';
import { pushPublicKey } from '../../../../lib/push';

/** The public half of the VAPID pair, safe to hand to the browser. */
export async function GET() {
  const key = pushPublicKey();
  if (!key) return NextResponse.json({ error: 'push not configured' }, { status: 503 });
  return NextResponse.json({ key });
}
