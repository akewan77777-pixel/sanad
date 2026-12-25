import { NextResponse } from 'next/server';
import { exec, one } from '../../../../lib/db';
import { normalizePhone } from '../../../../lib/auth';
import { logAudit } from '../../../../lib/audit';

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: true });
  }
  const phone = normalizePhone(String(body.phone ?? ''));
  if (phone) {
    const user = await one<{ id: string; role: string }>(`select id, role from commerce.users where phone = $1 limit 1`, [phone]);
    if (user && user.role === 'student') {
      await exec(`insert into commerce.password_resets (phone, note) values ($1, $2)`, [
        phone,
        'طلب استعادة كلمة مرور من شاشة الدخول',
      ]);
      await exec(
        `insert into commerce.notifications (user_id, title, body)
         select id, 'طلب استعادة كلمة مرور', $1 from commerce.users where role = 'admin'`,
        [`الطالب صاحب الرقم ${phone} طلب كلمة مرور جديدة.`],
      );
      await logAudit({ action: 'auth.reset_requested', entity: 'user', entityId: user.id, meta: { phone } });
    }
  }
  return NextResponse.json({ ok: true });
}
