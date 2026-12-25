import { NextResponse } from 'next/server';
import { q } from '../../../../lib/db';
import { nudgeAbsentStudents, checkExamReminders } from '../../../../lib/reminders';
import { buildBackup } from '../../../../lib/backup';
import { sendDocumentToOwner } from '../../../../lib/telegram';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * Daily job (Vercel Cron). Vercel sends the CRON_SECRET as a bearer token; with
 * no secret configured the route stays closed rather than open.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ ok: false, reason: 'no secret' }, { status: 503 });
  if (request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  // Students who have not opened the app for two days: one gentle nudge, at
  // most once every three days each.
  const idle = await q<{ id: string }>(
    `select u.id
       from commerce.users u
      where u.telegram_chat_id is not null
        and u.is_active
        and u.role = 'student'
        and coalesce(
              (select max(s.last_seen_at) from commerce.sessions s where s.user_id = u.id),
              u.created_at
            ) < now() - interval '2 days'`,
  ).catch(() => []);

  let nudged = 0;
  for (const row of idle) {
    if (await nudgeAbsentStudents(row.id)) nudged += 1;
  }

  // Tomorrow's exams, for the students who set a date.
  const exams = await q<{ user_id: string; title: string; exam_at: string }>(
    `select user_id, title, exam_at::text as exam_at
       from commerce.exam_dates
      where notified_at is null
        and exam_at between now() + interval '20 hours' and now() + interval '28 hours'`,
  ).catch(() => []);
  let reminded = 0;
  for (const row of exams) {
    await checkExamReminders(row.user_id).catch(() => 0);
    reminded += 1;
  }

  // Daily backup: the whole database as one JSON file, sent to the owner's own
  // chat. Telegram keeps the history, so the last seven are always there.
  let backup = { ok: false, bytes: 0 };
  try {
    const file = await buildBackup();
    const body = JSON.stringify(file);
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    const stamp = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
    const counts = Object.entries(file.meta.counts).map(([k, v]) => `${k}: ${v}`).join(' · ');
    const sent = await sendDocumentToOwner(
      `kewex-backup-${stamp}.json`,
      body,
      `<b>نسخة احتياطية يومية</b>\n${stamp}\n${counts}`.slice(0, 900),
    );
    backup = { ok: sent, bytes: Buffer.byteLength(body) };
  } catch {
    backup = { ok: false, bytes: 0 };
  }

  return NextResponse.json({ ok: true, nudged, reminded, backup });
}
