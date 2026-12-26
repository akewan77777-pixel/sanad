import { BRAND } from '@/lib/brand';
import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser } from '../../../../lib/session';
import { restoreBackup } from '../../../../lib/backup';
import { logAudit } from '../../../../lib/audit';

export const dynamic = 'force-dynamic';
export const maxDuration = 120;

/** The word an admin has to type before a restore is allowed to write anything. */
const RESTORE_WORD = 'استرجاع';

/**
 * Two steps in one endpoint: `mode=check` reads the file and reports what is in
 * it, `mode=restore` writes it. Both need the typed word, so a stray tap cannot
 * start a restore, and neither step ever deletes a row.
 */
export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || user.role !== 'admin' || user.admin_scope !== 'owner') return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const form = await req.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: 'bad_request', message: 'مفيش ملف في الطلب.' }, { status: 400 });

  const mode = String(form.get('mode') ?? 'check');
  const confirm = String(form.get('confirm') ?? '').trim();
  const file = form.get('file');
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: 'no_file', message: 'اختار ملف النسخة الاحتياطية الأول.' }, { status: 400 });
  }
  if (confirm !== RESTORE_WORD) {
    return NextResponse.json({ error: 'confirm', message: `اكتب كلمة «${RESTORE_WORD}» في الخانة عشان نتأكد إنك قاصد.` }, { status: 400 });
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(await file.text());
  } catch {
    return NextResponse.json({ error: 'not_json', message: `الملف مش JSON صالح — غالبًا مش نسخة ${BRAND.name}.` }, { status: 400 });
  }

  const report = await restoreBackup(parsed, { dryRun: mode !== 'restore' });

  if (!report.ok) {
    return NextResponse.json({ error: 'restore_failed', ...report }, { status: 400 });
  }

  if (!report.dryRun) {
    await logAudit({
      actorId: user.id,
      actorPhone: user.phone,
      action: 'admin.backup_restored',
      entity: 'settings',
      entityId: 'backup',
      meta: { written: report.written, file_created_at: report.created_at },
    }).catch(() => null);
  }

  return NextResponse.json(report);
}
