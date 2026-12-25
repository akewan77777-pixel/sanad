import { NextRequest } from 'next/server';
import { exec } from '../../../../lib/db';
import { getSessionUser } from '../../../../lib/session';

/**
 * The player reports the length it actually loaded, and we keep it. This is the
 * only reliable free route left: YouTube's watch page and InnerTube no longer
 * hand out lengthSeconds to a plain server fetch.
 */
export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: 'unauthorized' }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { lessonId?: string; seconds?: number } | null;
  const lessonId = body?.lessonId ?? '';
  const seconds = Math.round(Number(body?.seconds ?? 0));
  if (!lessonId || !Number.isFinite(seconds) || seconds <= 0) return Response.json({ ok: false });
  await exec(
    `update commerce.lessons set duration_seconds = $2 where id = $1 and (duration_seconds is null or duration_seconds <= 0)`,
    [lessonId, seconds],
  ).catch(() => null);
  return Response.json({ ok: true });
}
