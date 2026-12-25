'use server';

import { requireUser } from '../../../lib/session';
import { createLinkCode, unlinkChat } from '../../../lib/telegram-link';

/** The code the student sends the bot; single use, valid for an hour. */
export async function startTelegramLink() {
  const user = await requireUser();
  return createLinkCode(user.id);
}

export async function stopTelegramLink() {
  const user = await requireUser();
  await unlinkChat(user.id);
}
