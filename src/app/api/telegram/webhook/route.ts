import { BRAND } from '@/lib/brand';
import { NextResponse } from 'next/server';
import { handleRegistrationMessage } from '../../../../lib/telegram-register';
import { bindChat, consumeLinkCode, sendToChat } from '../../../../lib/telegram-link';

export const runtime = 'nodejs';

type Update = {
  message?: {
    message_id?: number;
    text?: string;
    chat?: { id?: number; type?: string };
    from?: { id?: number; username?: string; first_name?: string };
  };
};

/**
 * Telegram calls this for every message the bot receives. The secret header is
 * what proves the call came from Telegram: without it anyone could post an
 * update and create student accounts.
 */
export async function POST(request: Request) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  const sent = request.headers.get('x-telegram-bot-api-secret-token');
  if (!secret || sent !== secret) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  const update = (await request.json().catch(() => null)) as Update | null;
  const message = update?.message;
  const chatId = message?.chat?.id;
  if (!chatId || !message?.text) return NextResponse.json({ ok: true });

  // «Start» from the app carries a one-time code: it links this chat to the
  // account that asked for it, so students never type a phone number.
  const start = /^\/start(?:\s+(\S+))?/i.exec(message.text.trim());
  if (start) {
    const code = start[1];
    if (code) {
      const userId = await consumeLinkCode(code).catch(() => null);
      if (userId) {
        await bindChat(userId, String(chatId)).catch(() => null);
        await sendToChat(
          String(chatId),
          `تم ربط حسابك بـ <b>${BRAND.name}</b> ✅\nهيوصلك هنا: أي مادة جديدة تنزل، نتيجتك لما تظهر، وتنبيه قبل الامتحان بيوم.`,
        );
        return NextResponse.json({ ok: true });
      }
      await sendToChat(String(chatId), 'الكود مش صحيح أو انتهت صلاحيته. اطلب كود جديد من صفحة الإعدادات في التطبيق.');
      return NextResponse.json({ ok: true });
    }
    await sendToChat(
      String(chatId),
      `أهلًا بيك في <b>${BRAND.name}</b> 👋\nعشان نربط حسابك، افتح التطبيق: الإعدادات ← إشعارات تليجرام ← «اربط حسابي»، وبعدين ابعتلي الكود اللي هيظهرلك.`,
    );
    return NextResponse.json({ ok: true });
  }

  const handle = message.from?.username ? `@${message.from.username}` : message.from?.first_name ?? String(chatId);
  try {
    await handleRegistrationMessage(String(chatId), handle, message.text);
  } catch {
    // never leak internals to the student; the next message can try again
  }
  return NextResponse.json({ ok: true });
}
