import { NextResponse } from 'next/server';
import { one } from '../../../../../lib/db';
import { getSessionUser } from '../../../../../lib/session';
import { imageBytes } from '../../../../../lib/image-bytes';

/** The announcement picture the admin uploaded from their device. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const { id } = await params;
  const row = await one<{ image_data: Buffer | null; image_mime: string | null }>(
    `select image_data, image_mime from commerce.announcements where id = $1`,
    [id],
  );
  if (!row?.image_data) return NextResponse.json({ error: 'not found' }, { status: 404 });
  return new Response(new Uint8Array(imageBytes(row.image_data)), {
    headers: {
      'Content-Type': row.image_mime ?? 'image/jpeg',
      'Cache-Control': 'private, max-age=300',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
