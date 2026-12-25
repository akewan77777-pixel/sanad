'use server';

import { revalidatePath } from 'next/cache';
import { exec } from '../../../lib/db';
import { requireUser } from '../../../lib/session';

export async function markAllRead() {
  const user = await requireUser();
  await exec(`update commerce.notifications set read_at = now() where user_id = $1 and read_at is null`, [user.id]);
  revalidatePath('/notifications');
  revalidatePath('/settings');
  revalidatePath('/home');
}
