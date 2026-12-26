import { BRAND, brandHost } from './brand';
import { normalizePhone, hashPassword, passwordProblem } from './auth';
import { exec, one } from './db';
import { getSetting, setSetting } from './settings';
import { bindAndDeliver } from './telegram-deliver';

const API = 'https://api.telegram.org';

function token(): string | null {
  const value = process.env.TELEGRAM_BOT_TOKEN;
  return value && value.includes(':') ? value : null;
}

/** A temporary password an admin can read out loud: no look-alikes, letters + digits. */
export function temporaryPassword(): string {
  const letters = 'abcdefghjkmnpqrstuvwxyz';
  const digits = '23456789';
  const pick = (set: string, n: number) =>
    Array.from({ length: n }, () => set[Math.floor(Math.random() * set.length)]).join('');
  const value = pick(letters, 2) + pick(digits, 4) + pick(letters, 2);
  return passwordProblem(value) ? `${value}7` : value;
}

export async function sendMessage(chatId: string | number, text: string): Promise<boolean> {
  const t = token();
  if (!t) return false;
  try {
    const res = await fetch(`${API}/bot${t}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML', disable_web_page_preview: true }),
      cache: 'no-store',
    });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean };
    return Boolean(data.ok);
  } catch {
    return false;
  }
}

type Pending = { phone: string; name: string | null; askedAt: string };

/**
 * Registration through the bot. The student only ever sends their own number
 * and name: the password is generated here, handed to the student once in
 * Telegram, and never written to the database in clear or logged anywhere.
 */
export async function handleRegistrationMessage(chatId: string, from: string, text: string): Promise<void> {
  const body = (text || '').trim();
  const done = await getSetting<{ phone: string; at: string }>(`tg.registered.${chatId}`).catch(() => null);
  if (done?.phone) {
    // a chat we created the account for: make sure the link is stored, and push
    // anything the owner queued since (a reset, a new password).
    await bindAndDeliver(done.phone, chatId).catch(() => null);
    await sendMessage(
      chatId,
      `حسابك اتعمل بالفعل على الرقم <b>${done.phone}</b>.\nادخل من ${brandHost}، ولو نسيت كلمة السر استخدم «نسيت كلمة السر؟».`,
    );
    return;
  }

  const pending = await getSetting<Pending>(`tg.pending.${chatId}`).catch(() => null);

  // step 1: a phone number
  const phone = normalizePhone(body);
  if (/^01[0125]\d{8}$/.test(phone) && body.replace(/[^\d]/g, '').length >= 10) {
    const existing = await one<{ id: string; must_change_password: boolean }>(
      `select id, must_change_password from commerce.users where phone = $1`,
      [phone],
    );
    if (existing) {
      // an account the owner made by hand: this chat is now bound to it, and the
      // credentials he generated are delivered right here.
      const linked = await bindAndDeliver(phone, chatId).catch(() => ({ bound: false, delivered: 0 }));
      if (linked.delivered > 0) return;
      await sendMessage(
        chatId,
        `الرقم <b>${phone}</b> متسجل عندنا بالفعل.\nادخل من ${brandHost} بالرقم ده، ولو مش فاكر كلمة السر اضغط «نسيت كلمة السر؟» وهتوصلك طريقة تغييرها.`,
      );
      return;
    }
    await setSetting(`tg.pending.${chatId}`, { phone, name: null, askedAt: new Date().toISOString() });
    await sendMessage(chatId, 'تمام 👌 ابعتلي اسمك بالكامل زي ما هو في الكلية.');
    return;
  }

  // step 2: the name, once we already have the number
  if (pending?.phone) {
    const name = body.replace(/\s+/g, ' ').slice(0, 120);
    if (name.length < 3) {
      await sendMessage(chatId, 'اكتب الاسم بالكامل من فضلك.');
      return;
    }
    const clash = await one<{ id: string }>(`select id from commerce.users where phone = $1`, [pending.phone]);
    if (clash) {
      await setSetting(`tg.pending.${chatId}`, { phone: '', name: null, askedAt: '' });
      await sendMessage(chatId, `الرقم <b>${pending.phone}</b> اتسجل قبل كده. ادخل من ${brandHost}.`);
      return;
    }
    const temp = temporaryPassword();
    const hash = await hashPassword(temp);
    await exec(
      `insert into commerce.users (phone, full_name, role, password_hash, must_change_password)
       values ($1,$2,'student',$3,true)`,
      [pending.phone, name, hash],
    );
    await setSetting(`tg.registered.${chatId}`, { phone: pending.phone, at: new Date().toISOString() });
    await exec(`update commerce.users set telegram_chat_id = $2 where phone = $1 and telegram_chat_id is null`, [pending.phone, chatId]).catch(() => null);
    await setSetting(`tg.pending.${chatId}`, { phone: '', name: null, askedAt: '' });
    await sendMessage(
      chatId,
      `اتعمل حسابك ✅\n\n<b>الرقم:</b> ${pending.phone}\n<b>كلمة السر المؤقتة:</b> <code>${temp}</code>\n\nادخل من ${brandHost} بالرقم ده، والتطبيق هيطلب منك تغيّر كلمة السر على طول. بعد ما تغيّرها الرسالة دي مش هتنفع.`,
    );
    // the owner hears who was created: no password travels to him
    const owner = await getSetting<{ id?: string }>('telegram.owner').catch(() => null);
    const ownerChat = owner?.id ?? process.env.TELEGRAM_CHAT_ID;
    if (ownerChat) {
      const when = new Date().toLocaleString('ar-EG', { timeZone: 'Africa/Cairo' });
      await sendMessage(
        String(ownerChat),
        `طالب جديد سجّل نفسه 🤍\n<b>الاسم:</b> ${name}\n<b>الرقم:</b> ${pending.phone}\n<b>تليجرام:</b> ${from || '—'}\n<b>الوقت:</b> ${when}\n\nكلمة السر المؤقتة اتبعتت للطالب نفسه ومش بتتسجل عندنا.`,
      );
    }
    return;
  }

  await sendMessage(chatId, 'ابعتلي رقم الموبايل اللي هتسجل بيه على المنصة، زي 01012345678.');
}
