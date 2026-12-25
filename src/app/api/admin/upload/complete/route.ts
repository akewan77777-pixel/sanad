import { NextRequest } from 'next/server';
import { exec, q, one } from '../../../../../lib/db';
import { getSessionUser } from '../../../../../lib/session';
import { logAudit } from '../../../../../lib/audit';
import { notifyStudents } from '../../../../../lib/notify';

export const dynamic = 'force-dynamic';

const MAX_TOTAL = 80 * 1024 * 1024;

/** Assemble the slices, check it really is a whole PDF, and store the material. */
export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || user.role !== 'admin') return Response.json({ error: 'unauthorized' }, { status: 401 });

  const body = (await req.json().catch(() => null)) as
    | {
        uploadId?: string;
        total?: number;
        subjectId?: string;
        unitId?: string | null;
        title?: string;
        description?: string | null;
        pageCount?: number | null;
        downloadAllowed?: boolean;
        isPublished?: boolean;
        fileName?: string;
      }
    | null;

  const uploadId = String(body?.uploadId ?? '');
  const total = Number(body?.total ?? 0);
  const subjectId = String(body?.subjectId ?? '');
  const title = String(body?.title ?? '').trim().slice(0, 200);
  if (!/^[0-9a-f-]{36}$/i.test(uploadId) || !Number.isInteger(total) || total < 1 || total > 400) {
    return Response.json({ error: 'bad-upload' }, { status: 400 });
  }
  if (!subjectId || !title) return Response.json({ error: 'missing' }, { status: 400 });

  const subject = await one<{ id: string }>(`select id from commerce.subjects where id = $1`, [subjectId]);
  if (!subject) return Response.json({ error: 'subject_not_found' }, { status: 404 });

  const parts = await q<{ idx: number; data: Buffer }>(
    `select idx, data from commerce.upload_chunks where upload_id = $1 order by idx asc`,
    [uploadId],
  );
  if (parts.length !== total) {
    await exec(`delete from commerce.upload_chunks where upload_id = $1`, [uploadId]);
    return Response.json({ error: 'incomplete', got: parts.length, expected: total }, { status: 400 });
  }

  const buf = Buffer.concat(parts.map((p) => Buffer.from(p.data)));
  await exec(`delete from commerce.upload_chunks where upload_id = $1`, [uploadId]);

  if (buf.length > MAX_TOTAL) return Response.json({ error: 'size' }, { status: 413 });
  if (buf.subarray(0, 5).toString('latin1') !== '%PDF-') return Response.json({ error: 'type' }, { status: 400 });
  if (buf.subarray(Math.max(0, buf.length - 2048)).toString('latin1').indexOf('%%EOF') === -1) {
    return Response.json({ error: 'corrupt' }, { status: 400 });
  }

  const row = await one<{ id: string }>(
    `insert into commerce.materials (subject_id, unit_id, title, description, file_name, mime_type, byte_size, file_data, page_count, download_allowed, is_published, created_by)
     values ($1,$2,$3,$4,$5,'application/pdf',$6,$7,$8,$9,$10,$11) returning id`,
    [
      subjectId,
      body?.unitId || null,
      title,
      (body?.description ?? '').toString().slice(0, 600) || null,
      (body?.fileName ?? 'lecture.pdf').toString().slice(0, 200),
      buf.length,
      buf,
      Number(body?.pageCount) > 0 ? Number(body?.pageCount) : null,
      body?.downloadAllowed !== false,
      body?.isPublished !== false,
      user.id,
    ],
  );

  await logAudit({
    actorId: user.id,
    actorPhone: user.phone,
    action: 'admin.material_uploaded',
    entity: 'subject',
    entityId: subjectId,
    meta: { title, bytes: buf.length, chunks: total },
  });

  if (body?.isPublished !== false) {
    await notifyStudents(`ملخص جديد: ${title}`, 'نزل في مكتبة الملخصات.');
  }

  return Response.json({ ok: true, id: row?.id ?? null, bytes: buf.length });}
