import { getSetting, setSetting } from './settings';

const API = 'https://api.telegram.org';

function token(): string | null {
  const value = process.env.TELEGRAM_BOT_TOKEN;
  return value && value.includes(':') ? value : null;
}

export function telegramConfigured(): boolean {
  return Boolean(token());
}

export function botUsername(): string {
  return process.env.TELEGRAM_BOT_USERNAME || 'fahimnotifybot';
}

async function ownerChatId(): Promise<string | null> {
  const stored = await getSetting<{ id?: string }>('telegram.owner').catch(() => null);
  if (stored?.id) return stored.id;
  return process.env.TELEGRAM_CHAT_ID ?? null;
}

/**
 * The owner has to open the bot once for Telegram to allow messages; whatever
 * he sends lands here and his chat id is kept from then on.
 */
export async function captureOwnerChat(): Promise<{ ok: boolean; id?: string; name?: string }> {
  const t = token();
  if (!t) return { ok: false };
  try {
    const res = await fetch(`${API}/bot${t}/getUpdates?limit=20&timeout=0`, { cache: 'no-store' });
    const data = (await res.json()) as {
      ok?: boolean;
      result?: { message?: { chat?: { id?: number; first_name?: string; username?: string } }; my_chat_member?: { chat?: { id?: number } } }[];
    };
    if (!data.ok || !Array.isArray(data.result) || data.result.length === 0) return { ok: false };
    for (let i = data.result.length - 1; i >= 0; i -= 1) {
      const chat = data.result[i]?.message?.chat ?? data.result[i]?.my_chat_member?.chat;
      if (chat?.id) {
        await setSetting('telegram.owner', {
          id: String(chat.id),
          name: (chat as { first_name?: string }).first_name ?? null,
          at: new Date().toISOString(),
        });
        return { ok: true, id: String(chat.id), name: (chat as { first_name?: string }).first_name };
      }
    }
    return { ok: false };
  } catch {
    return { ok: false };
  }
}

/** The owner's own feed: what just went out to the students, and to whom. */
export async function notifyOwner(text: string): Promise<{ ok: boolean; id?: number; at?: number; chat?: string }> {
  const t = token();
  if (!t) return { ok: false };
  const chat = await ownerChatId();
  if (!chat) return { ok: false };
  try {
    const res = await fetch(`${API}/bot${t}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chat,
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
      cache: 'no-store',
    });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; result?: { message_id?: number; date?: number } };
    return { ok: Boolean(data.ok), id: data.result?.message_id, at: data.result?.date, chat };
  } catch {
    return { ok: false };
  }
}

/** Send a file to the owner's chat (the daily backup uses this). */
export async function sendDocumentToOwner(filename: string, body: string, caption: string): Promise<boolean> {
  const t = token();
  if (!t) return false;
  const chat = await ownerChatId();
  if (!chat) return false;
  try {
    const form = new FormData();
    form.append('chat_id', chat);
    form.append('caption', caption.slice(0, 900));
    form.append('document', new Blob([body], { type: 'application/json' }), filename);
    const res = await fetch(`${API}/bot${t}/sendDocument`, { method: 'POST', body: form, cache: 'no-store' });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean };
    return Boolean(data.ok);
  } catch {
    return false;
  }
}
