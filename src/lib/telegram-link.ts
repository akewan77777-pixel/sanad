import { exec, one, q } from './db';
import { getSetting, setSetting } from './settings';
import { botUsername } from './telegram';

const API = 'https://api.telegram.org';

function token(): string | null {
  const value = process.env.TELEGRAM_BOT_TOKEN;
  return value && value.includes(':') ? value : null;
}

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function makeCode(): string {
  return Array.from({ length: 8 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join('');
}

/** A one-time code the student hands to the bot; it is what proves the chat is theirs. */
export async function createLinkCode(userId: string): Promise<{ code: string; url: string; bot: string }> {
  const code = makeCode();
  await setSetting(`tg.link.${code}`, { userId, at: new Date().toISOString() });
  const bot = botUsername();
  return { code, url: `https://t.me/${bot}?start=${code}`, bot };
}

const TTL_MS = 60 * 60 * 1000;

/** Consume the code (single use) and return the account it belongs to. */
export async function consumeLinkCode(code: string): Promise<string | null> {
  const clean = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (clean.length < 6) return null;
  const row = await getSetting<{ userId?: string; at?: string }>(`tg.link.${clean}`).catch(() => null);
  if (!row?.userId) return null;
  await exec(`delete from commerce.settings where key = $1`, [`tg.link.${clean}`]);
  const at = row.at ? Date.parse(row.at) : 0;
  if (!at || Date.now() - at > TTL_MS) return null;
  return row.userId;
}

export async function bindChat(userId: string, chatId: string): Promise<void> {
  await exec(`update commerce.users set telegram_chat_id = $2 where id = $1`, [userId, chatId]);
}

export async function unlinkChat(userId: string): Promise<void> {
  await exec(`update commerce.users set telegram_chat_id = null where id = $1`, [userId]);
}

export async function chatOf(userId: string): Promise<string | null> {
  const row = await one<{ telegram_chat_id: string | null }>(
    `select telegram_chat_id from commerce.users where id = $1 limit 1`,
    [userId],
  );
  return row?.telegram_chat_id ?? null;
}

export async function sendToChat(chatId: string, text: string): Promise<boolean> {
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

/** One student, if their chat is linked. */
export async function notifyStudent(userId: string, text: string): Promise<boolean> {
  const chat = await chatOf(userId);
  if (!chat) return false;
  return sendToChat(chat, text);
}

/** Every linked student who follows this subject (favourited a file or sat its exam). */
export async function notifySubjectStudents(subjectId: string, text: string): Promise<number> {
  const rows = await q<{ chat: string }>(
    `select distinct u.telegram_chat_id as chat
       from commerce.users u
      where u.telegram_chat_id is not null
        and u.is_active
        and (
          exists (select 1 from commerce.favorites f join commerce.materials m on m.id = f.material_id where f.user_id = u.id and m.subject_id = $1)
          or exists (select 1 from commerce.attempts a join commerce.exams e on e.id = a.exam_id where a.user_id = u.id and e.subject_id = $1)
        )`,
    [subjectId],
  ).catch(() => []);
  let sent = 0;
  for (const row of rows) {
    if (await sendToChat(row.chat, text)) sent += 1;
  }
  return sent;
}

/** Every linked student — used for a new exam announcement. */
export async function notifyAllStudents(text: string): Promise<number> {
  const rows = await q<{ chat: string }>(
    `select telegram_chat_id as chat from commerce.users where telegram_chat_id is not null and is_active`,
  ).catch(() => []);
  let sent = 0;
  for (const row of rows) {
    if (await sendToChat(row.chat, text)) sent += 1;
  }
  return sent;
}
