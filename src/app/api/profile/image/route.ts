import { NextResponse } from 'next/server';
import { exec } from '../../../../lib/db';
import { getSessionUser } from '../../../../lib/session';
import { logAudit } from '../../../../lib/audit';

function imageKind(buf: Buffer): string | null {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buf.length > 12 && buf.subarray(0, 4).toString('latin1') === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WEBP') return 'image/webp';
  return null;
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const form = await req.formData().catch(() => null);
  const slot = String(form?.get('slot') ?? '');
  const file = form?.get('file');
  if (slot !== 'avatar' && slot !== 'cover') return NextResponse.json({ error: 'bad-slot' }, { status: 400 });
  if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: 'no-file' }, { status: 400 });

  const max = slot === 'avatar' ? 2 * 1024 * 1024 : 4 * 1024 * 1024;
  if (file.size > max) return NextResponse.json({ error: 'size' }, { status: 413 });

  const buf = Buffer.from(await file.arrayBuffer());
  const mime = imageKind(buf);
  if (!mime) return NextResponse.json({ error: 'type' }, { status: 415 });

  // store the picture at the size it is actually shown, so a phone never
  // downloads a 150 kB photo to paint a 32-pixel circle
  let stored = buf;
  let storedMime = mime;
  try {
    const sharp = (await import('sharp')).default;
    const edge = slot === 'avatar' ? 256 : 1280;
    stored = await sharp(buf).rotate().resize({ width: edge, height: edge, fit: 'inside', withoutEnlargement: true }).webp({ quality: slot === 'avatar' ? 82 : 78 }).toBuffer();
    storedMime = 'image/webp';
  } catch {
    stored = buf;
    storedMime = mime;
  }

  if (slot === 'avatar') {
    await exec(`update commerce.users set avatar_data = $2, avatar_mime = $3, avatar_key = null, updated_at = now() where id = $1`, [user.id, stored, storedMime]);
  } else {
    await exec(`update commerce.users set cover_data = $2, cover_mime = $3, updated_at = now() where id = $1`, [user.id, stored, storedMime]);
  }
  await logAudit({ actorId: user.id, actorPhone: user.phone, action: `profile.${slot}_updated`, entity: 'user', entityId: user.id, meta: { bytes: stored.length, mime: storedMime } });
  return NextResponse.json({ ok: true, slot, bytes: stored.length });
}
