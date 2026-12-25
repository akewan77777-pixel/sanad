import { NextResponse } from 'next/server';
import { one } from '../../../../../lib/db';
import { getSessionUser } from '../../../../../lib/session';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const { id } = await params;
  const row = await one<{ file_data: Buffer | null; file_name: string; download_allowed: boolean }>(
    `select file_data, file_name, download_allowed from commerce.materials where id = $1 and is_published`,
    [id],
  );
  if (!row?.file_data) return NextResponse.json({ error: 'not found' }, { status: 404 });

  const download = new URL(req.url).searchParams.get('download') === '1';
  if (download && !row.download_allowed) return NextResponse.json({ error: 'download disabled' }, { status: 403 });

  const safeName = row.file_name.replace(/["\\\r\n]/g, '_');
  // pg hands back a Buffer, but a JSON-serialised row can arrive as {type:'Buffer',data:[...]}.
  // Normalise both to raw bytes so the browser always gets a real PDF, never JSON.
  const raw = row.file_data as unknown;
  let bytes: Buffer = Buffer.isBuffer(raw)
    ? raw
    : Array.isArray((raw as { data?: number[] })?.data)
      ? Buffer.from((raw as { data: number[] }).data)
      : Buffer.from(raw as ArrayBuffer);

  // Some older rows were stored JSON-encoded ({"type":"Buffer","data":[...]}).
  // Decode those on the way out so every PDF opens and the payload is not inflated.
  if (bytes.subarray(0, 16).toString('latin1').startsWith('{"type":"Buffer"')) {
    try {
      const parsed = JSON.parse(bytes.toString('utf8')) as { data?: number[] };
      if (Array.isArray(parsed?.data)) bytes = Buffer.from(parsed.data);
    } catch {
      /* leave the bytes untouched if the envelope is not valid JSON */
    }
  }

  return new Response(new Uint8Array(bytes), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Length': String(bytes.byteLength),
      'Content-Disposition': `${download ? 'attachment' : 'inline'}; filename="${encodeURIComponent(safeName)}"`,
      'Cache-Control': 'private, max-age=0, must-revalidate',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
