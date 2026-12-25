'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { exec, one } from '../../../lib/db';
import { getSessionUser } from '../../../lib/session';
import { hashPassword, passwordProblem, sha256, verifyPassword } from '../../../lib/auth';
import { logAudit } from '../../../lib/audit';

export async function updateProfile(formData: FormData) {
  const user = await getSessionUser();
  if (!user) redirect('/');
  const fullName = String(formData.get('fullName') ?? '').trim().slice(0, 80);
  if (fullName.length < 3) redirect('/settings?err=name');
  await exec(`update commerce.users set full_name = $2, updated_at = now() where id = $1`, [user.id, fullName]);
  await logAudit({ actorId: user.id, actorPhone: user.phone, action: 'profile.updated', entity: 'user', entityId: user.id });
  revalidatePath('/settings');
  redirect('/settings?ok=profile');
}

export async function changePassword(formData: FormData) {
  const user = await getSessionUser();
  if (!user) redirect('/');
  const current = String(formData.get('current') ?? '');
  const next = String(formData.get('next') ?? '');
  const confirm = String(formData.get('confirm') ?? '');
  if (next !== confirm) redirect('/settings?err=pmatch');
  const problem = passwordProblem(next);
  if (problem) redirect('/settings?err=pweak');
  const row = await one<{ password_hash: string }>(`select password_hash from commerce.users where id = $1`, [user.id]);
  if (!row) redirect('/settings?err=pweak');
  const ok = await verifyPassword(current, row.password_hash);
  if (!ok) redirect('/settings?err=pcurrent');
  const hash = await hashPassword(next);
  await exec(`update commerce.users set password_hash = $2, must_change_password = false, updated_at = now() where id = $1`, [user.id, hash]);
  const token = (await cookies()).get('c1_session')?.value;
  const keep = token ? sha256(token) : null;
  await exec(
    `update commerce.sessions set revoked_at = now()
      where user_id = $1 and revoked_at is null and ($2::text is null or token_hash <> $2)`,
    [user.id, keep],
  );
  await logAudit({ actorId: user.id, actorPhone: user.phone, action: 'auth.password_changed', entity: 'user', entityId: user.id });
  revalidatePath('/settings');
  redirect('/settings?ok=password');
}

export async function revokeSession(formData: FormData) {
  const user = await getSessionUser();
  if (!user) return;
  const sessionId = String(formData.get('sessionId') ?? '');
  if (!sessionId) return;
  await exec(`update commerce.sessions set revoked_at = now() where id = $1 and user_id = $2`, [sessionId, user.id]);
  await logAudit({ actorId: user.id, actorPhone: user.phone, action: 'auth.session_revoked', entity: 'session', entityId: sessionId });
  revalidatePath('/settings');
}

export async function markNotificationsRead() {
  const user = await getSessionUser();
  if (!user) return;
  await exec(`update commerce.notifications set read_at = now() where user_id = $1 and read_at is null`, [user.id]);
  revalidatePath('/settings');
}

/** Sniff the real image type from its first bytes; the browser's mime is not trusted. */
function imageKind(buf: Buffer): { mime: string } | null {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { mime: 'image/jpeg' };
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { mime: 'image/png' };
  if (buf.length > 12 && buf.subarray(0, 4).toString('latin1') === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WEBP') return { mime: 'image/webp' };
  return null;
}

/** Cover or avatar for the student's own personal page. */
export async function updateProfileImage(formData: FormData) {
  const user = await getSessionUser();
  if (!user) return;
  const slot = String(formData.get('slot') ?? '');
  if (slot !== 'avatar' && slot !== 'cover') return;
  const file = formData.get('file');
  if (!(file instanceof File) || file.size === 0) return;

  const max = slot === 'avatar' ? 2 * 1024 * 1024 : 4 * 1024 * 1024;
  if (file.size > max) return void (await failRedirect(slot, 'size'));

  const buf = Buffer.from(await file.arrayBuffer());
  const kind = imageKind(buf);
  if (!kind) return void (await failRedirect(slot, 'type'));

  if (slot === 'avatar') {
    await exec(`update commerce.users set avatar_data = $2, avatar_mime = $3, updated_at = now() where id = $1`, [user.id, buf, kind.mime]);
  } else {
    await exec(`update commerce.users set cover_data = $2, cover_mime = $3, updated_at = now() where id = $1`, [user.id, buf, kind.mime]);
  }
  await logAudit({ actorId: user.id, actorPhone: user.phone, action: `profile.${slot}_updated`, entity: 'user', entityId: user.id, meta: { bytes: buf.length, mime: kind.mime } });
  revalidatePath('/me');
  revalidatePath('/settings');
}

async function failRedirect(slot: string, code: string) {
  const { redirect } = await import('next/navigation');
  redirect(`/me?error=${code}&slot=${slot}`);
}
