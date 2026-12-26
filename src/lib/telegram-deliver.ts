import { BRAND, brandHost } from './brand';
import { exec, one, q } from './db';
import { sendMessage } from './telegram-register';

/**
 * Getting the account details to the student himself.
 *
 * The owner creates accounts by hand, so the password is born on the server and
 * must reach that one student. Telegram can only message a chat that has opened
 * the bot first, so the message waits in the outbox until the student's first
 * message binds their chat to their account, then it goes out and the row is
 * marked delivered. Nothing is kept after delivery.
 */

export function credentialText(name: string, phone: string, temp: string): string {
  return [
    `أهلاً ${name} 🤍`,
    `حسابك على <b>${BRAND.name}</b> جاهز.`,
    '',
    `<b>الرقم:</b> ${phone}`,
    `<b>كلمة السر المؤقتة:</b> <code>${temp}</code>`,
    '',
    `ادخل من ${brandHost} بالرقم ده، والتطبيق هيطلب منك تغيّر كلمة السر على طول.`,
  ].join('\n');
}

/** Keeps the message for the student, and sends it now if his chat is already bound. */
export async function queueCredentials(phone: string, name: string, temp: string): Promise<'sent' | 'queued' | 'none'> {
  const user = await one<{ id: string; telegram_chat_id: string | null }>(
    `select id, telegram_chat_id from commerce.users where phone = $1`,
    [phone],
  ).catch(() => null);
  if (!user) return 'none';
  const body = credentialText(name || 'طالب', phone, temp);
  const row = await one<{ id: string }>(
    `insert into commerce.telegram_outbox (user_id, phone, body) values ($1,$2,$3) returning id`,
    [user.id, phone, body],
  ).catch(() => null);
  if (user.telegram_chat_id) {
    const ok = await sendMessage(user.telegram_chat_id, body);
    if (ok && row?.id) {
      // the row keeps the fact that it went out, never the password itself
      await exec(`update commerce.telegram_outbox set delivered_at = now(), body = '' where id = $1`, [row.id]).catch(() => null);
      return 'sent';
    }
  }
  return 'queued';
}

/** Binds this chat to the account that owns the phone, and flushes anything waiting. */
export async function bindAndDeliver(phone: string, chatId: string): Promise<{ bound: boolean; delivered: number }> {
  const user = await one<{ id: string }>(`select id from commerce.users where phone = $1`, [phone]).catch(() => null);
  if (!user) return { bound: false, delivered: 0 };
  await exec(`update commerce.users set telegram_chat_id = $2, updated_at = now() where id = $1`, [user.id, chatId]).catch(() => null);
  const rows = await q<{ id: string; body: string }>(
    `select id, body from commerce.telegram_outbox where user_id = $1 and delivered_at is null order by created_at asc limit 5`,
    [user.id],
  ).catch(() => [] as { id: string; body: string }[]);
  let delivered = 0;
  for (const row of rows) {
    if (await sendMessage(chatId, row.body)) {
      await exec(`update commerce.telegram_outbox set delivered_at = now(), body = '' where id = $1`, [row.id]).catch(() => null);
      delivered += 1;
    }
  }
  return { bound: true, delivered };
}

/** The one-tap message the owner forwards on WhatsApp for a student who has not opened the bot. */
export function whatsappText(name: string, phone: string, temp: string | null): string {
  const lines = [`أهلاً ${name || 'طالب'} 🤍`, `حسابك على ${BRAND.name} جاهز.`];
  lines.push(`الرقم: ${phone}`);
  if (temp) lines.push(`كلمة السر المؤقتة: ${temp}`);
  lines.push(`ادخل من ${brandHost} والتطبيق هيطلب منك تغيّر كلمة السر.`);
  return lines.join('\n');
}

export function whatsappHref(phone: string | null | undefined, text: string): string {
  // Accounts created by email have no phone number at all, so this can be empty.
  const digits = (phone ?? '').replace(/\D/g, '');
  if (!digits) return '';
  const international = digits.startsWith('20') ? digits : `20${digits.replace(/^0/, '')}`;
  return `https://wa.me/${international}?text=${encodeURIComponent(text)}`;
}
