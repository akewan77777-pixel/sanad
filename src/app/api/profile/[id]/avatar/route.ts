import { NextResponse } from 'next/server';
import { one } from '../../../../../lib/db';
import { getSessionUser } from '../../../../../lib/session';
import { imageBytes } from '../../../../../lib/image-bytes';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const { id } = await params;
  const row = await one<{ avatar_data: Buffer | null; avatar_mime: string | null }>(
    `select avatar_data, avatar_mime from commerce.users where id = $1`,
    [id],
  );
  if (!row?.avatar_data) return NextResponse.json({ error: 'not found' }, { status: 404 });
  let data: Buffer = imageBytes(row.avatar_data);
  let mime = row.avatar_mime ?? 'image/jpeg';
  // older uploads were stored full size: shrink them on the way out
  if (data.length > 60 * 1024) {
    try {
      const sharp = (await import('sharp')).default;
      data = await sharp(imageBytes(row.avatar_data)).rotate().resize({ width: 192, height: 192, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
      mime = 'image/webp';
    } catch {
      /* keep the original */
    }
  }
  return new Response(new Uint8Array(data), {
    headers: {
      'Content-Type': mime,
      // the URL carries a version, so a changed avatar is a new URL: let the
      // phone keep it instead of pulling 150 KB again on every page
      'Cache-Control': new URL(req.url).searchParams.has('v') ? 'private, max-age=604800, immutable' : 'private, max-age=60',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
