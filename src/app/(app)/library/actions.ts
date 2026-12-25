'use server';

import { revalidatePath } from 'next/cache';
import { exec } from '../../../lib/db';
import { getSessionUser } from '../../../lib/session';

export async function toggleFavorite(formData: FormData) {
  const user = await getSessionUser();
  if (!user) return;
  const materialId = String(formData.get('materialId') ?? '');
  if (!materialId) return;
  const exists = await exec(`delete from commerce.favorites where user_id = $1 and material_id = $2`, [user.id, materialId]);
  if (exists === 0) {
    await exec(`insert into commerce.favorites (user_id, material_id) values ($1,$2) on conflict do nothing`, [user.id, materialId]);
  }
  revalidatePath('/library');
  revalidatePath(`/library/${materialId}`);
}
