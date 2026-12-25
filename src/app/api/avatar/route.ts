import { NextRequest } from 'next/server';
import { exec } from '../../../lib/db';
import { getSessionUser } from '../../../lib/session';

/** Saves the chosen parts, not a picture: the avatar is always redrawn from these. */
export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: 'unauthorized' }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { options?: Record<string, unknown> } | null;
  const options = body?.options ?? null;
  if (!options) return Response.json({ error: 'no options' }, { status: 400 });
  await exec(`update commerce.users set avatar_options = $2 where id = $1`, [user.id, JSON.stringify(options)]);
  return Response.json({ ok: true, url: `/api/avatar/${user.id}` });
}
