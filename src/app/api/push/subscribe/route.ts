import { NextResponse } from 'next/server';
import { exec } from '../../../../lib/db';
import { getSessionUser } from '../../../../lib/session';

type Sub = { endpoint?: string; keys?: { p256dh?: string; auth?: string } };

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { subscription?: Sub };
  const sub = body.subscription;
  const endpoint = sub?.endpoint ?? '';
  const p256dh = sub?.keys?.p256dh ?? '';
  const auth = sub?.keys?.auth ?? '';
  if (!endpoint || !p256dh || !auth) return NextResponse.json({ error: 'bad subscription' }, { status: 400 });

  await exec(
    `insert into commerce.push_subscriptions (user_id, endpoint, p256dh, auth, ua, last_ok_at)
     values ($1,$2,$3,$4,$5,now())
     on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh,
       auth = excluded.auth, ua = excluded.ua, failed_at = null`,
    [user.id, endpoint.slice(0, 800), p256dh.slice(0, 200), auth.slice(0, 200), (req.headers.get('user-agent') ?? '').slice(0, 300)],
  );
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const endpoint = new URL(req.url).searchParams.get('endpoint') ?? '';
  if (endpoint) {
    await exec(`delete from commerce.push_subscriptions where endpoint = $1 and user_id = $2`, [endpoint, user.id]);
  } else {
    await exec(`delete from commerce.push_subscriptions where user_id = $1`, [user.id]);
  }
  return NextResponse.json({ ok: true });
}
