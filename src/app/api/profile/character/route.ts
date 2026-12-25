import { NextResponse } from 'next/server';
import { readFile } from 'fs/promises';
import path from 'path';
import { exec } from '../../../../lib/db';
import { getSessionUser } from '../../../../lib/session';
import { logAudit } from '../../../../lib/audit';

/** The ready-made characters that ship with the app. */
const CHARACTERS = [
  'c01',
  'c02',
  'c03',
  'c04',
  'c05',
  'c06',
  'c07',
  'c08',
  'c09',
  'c10',
] as const;

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const body = (await req.json().catch(() => null)) as { key?: string } | null;
  const key = String(body?.key ?? '');
  if (!(CHARACTERS as readonly string[]).includes(key)) return NextResponse.json({ error: 'bad-key' }, { status: 400 });

  const file = path.join(process.cwd(), 'public', 'avatars', `${key}.png`);
  const buf = await readFile(file).catch(() => null);
  if (!buf) return NextResponse.json({ error: 'missing' }, { status: 500 });

  await exec(
    `update commerce.users set avatar_data = $2, avatar_mime = 'image/png', avatar_key = $3, updated_at = now() where id = $1`,
    [user.id, buf, key],
  );
  await logAudit({
    actorId: user.id,
    actorPhone: user.phone,
    action: 'profile.character_picked',
    entity: 'user',
    entityId: user.id,
    meta: { key },
  });
  return NextResponse.json({ ok: true, key });
}
