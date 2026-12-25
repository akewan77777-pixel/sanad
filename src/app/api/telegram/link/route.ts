import { NextResponse } from 'next/server';
import { getSessionUser } from '../../../../lib/session';
import { botUsername, captureOwnerChat, telegramConfigured } from '../../../../lib/telegram';

/**
 * Telegram only lets a bot write to someone who opened it first, so the first
 * message he sends the bot is what binds his chat.
 */
export async function POST() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  if (!telegramConfigured()) return NextResponse.json({ ok: false, reason: 'not configured' }, { status: 503 });
  const result = await captureOwnerChat();
  return NextResponse.json({ ok: result.ok, id: result.id ?? null, name: result.name ?? null, bot: botUsername() });
}

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  return NextResponse.json({ bot: botUsername(), configured: telegramConfigured() });
}
