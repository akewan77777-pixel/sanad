import { NextResponse } from 'next/server';
import { getSessionUser } from '../../../../lib/session';
import { buildBackup } from '../../../../lib/backup';
import { logAudit } from '../../../../lib/audit';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function stamp() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
}

/** One file with everything that matters, straight to the admin's device. */
export async function GET() {
  const user = await getSessionUser();
  if (!user || user.role !== 'admin' || user.admin_scope !== 'owner') return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const backup = await buildBackup();
  const body = JSON.stringify(backup, null, 0);
  await logAudit({
    actorId: user.id,
    actorPhone: user.phone,
    action: 'admin.backup_downloaded',
    entity: 'settings',
    entityId: 'backup',
    meta: { bytes: Buffer.byteLength(body), counts: backup.meta.counts },
  }).catch(() => null);

  return new Response(body, {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'content-disposition': `attachment; filename="kewex-backup-${stamp()}.json"`,
      'cache-control': 'no-store',
    },
  });
}
