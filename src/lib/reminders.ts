import { exec, one, q } from './db';
import { getSetting, setSetting } from './settings';
import { pushToUsers } from './push';
import { notifyStudent } from './telegram-link';

const TZ = 'Africa/Cairo';

function whenLabel(iso: string): string {
  const date = new Date(iso);
  const diffMs = date.getTime() - Date.now();
  const hours = Math.max(0, Math.round(diffMs / 3_600_000));
  const clock = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
    day: '2-digit',
    month: 'long',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: TZ,
  }).format(date);
  const left =
    hours < 1
      ? 'فاضل أقل من ساعة'
      : hours < 24
        ? `فاضل ${hours} ساعة`
        : `فاضل ${Math.round(hours / 24)} يوم`;
  return `${clock} · ${left}`;
}

/**
 * The reminder for an exam the student set himself. Runs on page load, which is
 * enough for an in-app + device notification, and never fires twice.
 */
export async function checkExamReminders(userId: string) {
  try {
    const due = await q<{ id: string; title: string; exam_at: string }>(
      `select id, title, exam_at::text as exam_at
         from commerce.exam_dates
        where user_id = $1
          and notified_at is null
          and exam_at > now() - interval '1 hour'
          and exam_at - (remind_hours || ' hours')::interval <= now()
        order by exam_at asc
        limit 3`,
      [userId],
    );
    for (const row of due) {
      const body = whenLabel(row.exam_at);
      await exec(`insert into commerce.notifications (user_id, title, body) values ($1,$2,$3)`, [
        userId,
        `امتحان قريب: ${row.title}`,
        body,
      ]);
      await exec(`update commerce.exam_dates set notified_at = now() where id = $1 and notified_at is null`, [row.id]);
      await pushToUsers([userId], { title: `امتحان قريب: ${row.title}`, body, url: '/me', tag: `exam-${row.id}` }).catch(() => null);
      void notifyStudent(userId, `<b>امتحان قريب</b>\n${row.title}\n${body}`).catch(() => false);
    }
    return due.length;
  } catch {
    return 0;
  }
}

/**
 * «وحشتنا» — a student who has not opened the app for two days gets one nudge,
 * at most once every three days so it never turns into nagging.
 */
export async function nudgeAbsentStudents(userId: string) {
  try {
    const row = await one<{ chat: string }>(
      `select telegram_chat_id as chat from commerce.users where id = $1`,
      [userId],
    ).catch(() => null);
    if (!row?.chat) return false;
    const active = await one<{ seen: string | null }>(
      `select max(s.last_seen_at)::text as seen from commerce.sessions s where s.user_id = $1`,
      [userId],
    ).catch(() => null);
    if (active?.seen && Date.now() - Date.parse(active.seen) < 2 * 24 * 60 * 60 * 1000) return false;
    const last = await getSetting<{ at?: string }>(`tg.nudge.${userId}`).catch(() => null);
    if (last?.at && Date.now() - Date.parse(last.at) < 3 * 24 * 60 * 60 * 1000) return false;
    await notifyStudent(
      userId,
      '<b>وحشتنا 👋</b>\nبقالك يومين مشفتش التطبيق. المذاكرة بتبدأ بخمس دقايق — افتح وكمّل من حيث وقفت.',
    );
    await setSetting(`tg.nudge.${userId}`, { at: new Date().toISOString() });
    return true;
  } catch {
    return false;
  }
}
