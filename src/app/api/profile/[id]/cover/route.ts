import { NextResponse } from 'next/server';
import { one } from '../../../../../lib/db';
import { getSessionUser } from '../../../../../lib/session';
import { imageBytes } from '../../../../../lib/image-bytes';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const { id } = await params;
  const row = await one<{ cover_data: Buffer | null; cover_mime: string | null }>(
    `select cover_data, cover_mime from commerce.users where id = $1`,
    [id],
  );
  if (!row?.cover_data) return NextResponse.json({ error: 'not found' }, { status: 404 });
  return new Response(new Uint8Array(imageBytes(row.cover_data)), {
    headers: {
      'Content-Type': row.cover_mime ?? 'image/jpeg',
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
