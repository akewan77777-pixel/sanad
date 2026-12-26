import { NextResponse } from 'next/server';
import { BRAND } from '../../../lib/brand';
import { getSessionUser } from '../../../../lib/session';
import { pushWithReport } from '../../../../lib/push';

/** «جرّب إشعار» — proves the whole chain on this phone and says the true reason when it can't. */
export async function POST() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const report = await pushWithReport(user.id, {
    title: BRAND.name,
    body: 'الإشعارات شغالة على الجهاز ده.',
    url: '/notifications',
    tag: 'kewex-test',
  });
  return NextResponse.json({ ok: report.sent > 0, ...report });
}
