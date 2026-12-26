import { BRAND } from './brand';
import { exec, one } from './db';
import { pushToUsers } from './push';
import { notifyOwner } from './telegram';
import { getNotificationPrefs, type NotificationPrefs } from './settings';

/**
 * One line in every active student's bell, and a system notification on every
 * device that turned notifications on. Used when something new lands: an
 * announcement, a summary, or an exam.
 */
export async function notifyStudents(title: string, body: string, userIds?: string[], url?: string) {
  try {
    if (userIds && userIds.length > 0) {
      await exec(
        `insert into commerce.notifications (user_id, title, body)
         select id, $1, $2 from commerce.users where id = any($3::uuid[]) and is_active`,
        [title, body, userIds],
      );
    } else {
      await exec(
        `insert into commerce.notifications (user_id, title, body)
         select id, $1, $2 from commerce.users where role = 'student' and is_active`,
        [title, body],
      );
    }
  } catch {
    /* a missed notice must never break the action that produced it */
  }
  // The bell is the record; the push is the tap on the shoulder.
  await pushToUsers(userIds && userIds.length > 0 ? userIds : null, { title, body, url }).catch(() => null);
}

async function studentCount(): Promise<number> {
  const row = await one<{ n: string }>(
    `select count(*)::text as n from commerce.users where role = 'student' and is_active`,
  ).catch(() => null);
  return Number(row?.n ?? 0);
}

/**
 * One event on the owner's Telegram feed, gated by its switch in Settings.
 * The switch is read per event so a change applies to the very next one.
 */
export async function notifyOwnerEvent(kind: keyof NotificationPrefs, text: string) {
  const prefs = await getNotificationPrefs().catch(() => null);
  if (prefs && prefs[kind] === false) return { ok: false, skipped: true };
  return notifyOwner(text).catch(() => ({ ok: false }));
}

/**
 * A publish event: the students get the bell and the push, the owner gets the
 * same event on Telegram with the thing that went out named.
 */
export async function publishNotice(opts: {
  title: string;
  body: string;
  url?: string;
  ownerLines: string[];
}) {
  await notifyStudents(opts.title, opts.body, undefined, opts.url);
  const count = await studentCount();
  const text = [`<b>${BRAND.name}</b>`, ...opts.ownerLines, `اتبعته لـ ${count} طالب · ${new Date().toLocaleString('ar-EG', { timeZone: 'Africa/Cairo' })}`].join('\n');
  await notifyOwnerEvent('publish', text);
}
