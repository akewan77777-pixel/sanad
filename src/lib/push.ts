import * as webpush from 'web-push';
import { exec, q } from './db';

export type PushPayload = { title: string; body: string; url?: string; tag?: string };

let ready = false;

function configure(): boolean {
  if (ready) return true;
  const pub = process.env.VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return false;
  try {
    webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:kewex@kewex.app', pub, priv);
    ready = true;
    return true;
  } catch {
    return false;
  }
}

export function pushPublicKey(): string | null {
  return process.env.VAPID_PUBLIC_KEY ?? null;
}

type Row = { id: string; endpoint: string; p256dh: string; auth: string };

/**
 * Sends a real system notification to every registered device. Dead endpoints
 * (404/410) are dropped so a wiped phone never blocks the rest.
 */
export async function pushToUsers(userIds: string[] | null, payload: PushPayload): Promise<{ sent: number; dropped: number }> {
  if (!configure()) return { sent: 0, dropped: 0 };
  let rows: Row[] = [];
  try {
    rows =
      userIds && userIds.length > 0
        ? await q<Row>(
            `select id, endpoint, p256dh, auth from commerce.push_subscriptions
              where user_id = any($1::uuid[]) and failed_at is null`,
            [userIds],
          )
        : await q<Row>(
            `select s.id, s.endpoint, s.p256dh, s.auth
               from commerce.push_subscriptions s
               join commerce.users u on u.id = s.user_id
              where u.role = 'student' and u.is_active and s.failed_at is null`,
          );
  } catch {
    return { sent: 0, dropped: 0 };
  }
  if (rows.length === 0) return { sent: 0, dropped: 0 };

  const body = JSON.stringify({
    title: payload.title,
    body: payload.body,
    url: payload.url ?? '/notifications',
    tag: payload.tag ?? 'kewex',
  });

  let sent = 0;
  let dropped = 0;
  await Promise.all(
    rows.map(async (row) => {
      try {
        await webpush.sendNotification({ endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } }, body, { TTL: 60 * 60 * 24 });
        sent += 1;
        await exec(`update commerce.push_subscriptions set last_ok_at = now(), failed_at = null where id = $1`, [row.id]);
      } catch (err) {
        const status = (err as { statusCode?: number }).statusCode ?? 0;
        if (status === 404 || status === 410) {
          dropped += 1;
          await exec(`delete from commerce.push_subscriptions where id = $1`, [row.id]);
        } else {
          await exec(`update commerce.push_subscriptions set failed_at = now() where id = $1`, [row.id]);
        }
      }
    }),
  );
  return { sent, dropped };
}


export type PushReport = {
  configured: boolean;
  registered: number;
  sent: number;
  dropped: number;
  failed: number;
  reasons: string[];
};

/**
 * The same send as pushToUsers, but it reports what really happened so the app
 * can tell the student the true reason instead of a generic line.
 */
export async function pushWithReport(userId: string, payload: PushPayload): Promise<PushReport> {
  const report: PushReport = { configured: configure(), registered: 0, sent: 0, dropped: 0, failed: 0, reasons: [] };
  if (!report.configured) {
    report.reasons.push('vapid_missing');
    return report;
  }
  let rows: Row[] = [];
  try {
    rows = await q<Row>(
      `select id, endpoint, p256dh, auth from commerce.push_subscriptions where user_id = $1`,
      [userId],
    );
  } catch (e) {
    report.reasons.push('db_error');
    return report;
  }
  report.registered = rows.length;
  if (rows.length === 0) {
    report.reasons.push('no_device');
    return report;
  }

  const body = JSON.stringify({
    title: payload.title,
    body: payload.body,
    url: payload.url ?? '/notifications',
    tag: payload.tag ?? 'kewex',
  });

  for (const row of rows) {
    try {
      await webpush.sendNotification({ endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } }, body, { TTL: 60 * 60 * 24 });
      report.sent += 1;
      await exec(`update commerce.push_subscriptions set last_ok_at = now(), failed_at = null where id = $1`, [row.id]);
    } catch (err) {
      const status = (err as { statusCode?: number }).statusCode ?? 0;
      if (status === 404 || status === 410) {
        report.dropped += 1;
        await exec(`delete from commerce.push_subscriptions where id = $1`, [row.id]);
        if (!report.reasons.includes('expired')) report.reasons.push('expired');
      } else {
        report.failed += 1;
        await exec(`update commerce.push_subscriptions set failed_at = now() where id = $1`, [row.id]);
        if (!report.reasons.includes('send_failed')) report.reasons.push(status ? `send_${status}` : 'send_failed');
      }
    }
  }
  return report;
}
