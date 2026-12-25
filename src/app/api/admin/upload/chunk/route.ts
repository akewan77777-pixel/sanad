import { NextRequest } from 'next/server';
import { exec } from '../../../../../lib/db';
import { getSessionUser } from '../../../../../lib/session';

export const dynamic = 'force-dynamic';

const MAX_CHUNK = 6 * 1024 * 1024;

/**
 * One slice of a PDF. Vercel caps a single request body at about 4.5MB, so a
 * big lecture file is sent in pieces and stitched together on complete.
 */
export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || user.role !== 'admin') return Response.json({ error: 'unauthorized' }, { status: 401 });

  const uploadId = req.headers.get('x-upload-id') ?? '';
  const index = Number(req.headers.get('x-chunk-index') ?? '-1');
  if (!/^[0-9a-f-]{36}$/i.test(uploadId) || !Number.isInteger(index) || index < 0 || index > 400) {
    return Response.json({ error: 'bad-chunk' }, { status: 400 });
  }

  const buf = Buffer.from(await req.arrayBuffer());
  if (buf.length === 0 || buf.length > MAX_CHUNK) return Response.json({ error: 'size' }, { status: 413 });

  await exec(
    `insert into commerce.upload_chunks (upload_id, idx, data) values ($1,$2,$3)
     on conflict (upload_id, idx) do update set data = excluded.data`,
    [uploadId, index, buf],
  );

  return Response.json({ ok: true, bytes: buf.length });
}
