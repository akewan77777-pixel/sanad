'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { exec, one } from '@/lib/db';
import { getSessionUser, destroySession, SESSION_COOKIE } from '@/lib/session';
import { hashPassword, verifyPassword, passwordProblem, sha256 } from '@/lib/auth';

export type Act = { ok: boolean; message: string };

const MAX_AVATAR = 2 * 1024 * 1024;
const IMAGES = ['image/png', 'image/jpeg', 'image/webp'];

/** The student's own row, or nobody. Every action here touches one row: the caller's. */
async function me() {
  const u = await getSessionUser();
  if (!u) redirect('/');
  return u;
}

/** الاسم والصورة: both land in the same row, and the greeting reads that row. */
export async function saveIdentity(_prev: Act | null, form: FormData): Promise<Act> {
  const u = await me();
  const name = String(form.get('name') ?? '').trim();
  const photo = form.get('photo');
  const hasPhoto = photo instanceof File && photo.size > 0;

  if (name.length < 2) return { ok: false, message: 'الاسم حرفين على الأقل.' };
  if (name.length > 60) return { ok: false, message: 'الاسم أطول من اللازم.' };
  if (hasPhoto) {
    const f = photo as File;
    if (f.size > MAX_AVATAR) return { ok: false, message: 'الصورة أكبر من ٢ ميجا.' };
    if (!IMAGES.includes(f.type)) return { ok: false, message: 'الصورة تكون PNG أو JPG أو WebP.' };
  }

  try {
    if (hasPhoto) {
      const f = photo as File;
      const bytes = Buffer.from(await f.arrayBuffer());
      await exec(
        `update commerce.users set full_name = $2, avatar_data = $3, avatar_mime = $4, avatar_key = null, updated_at = now() where id = $1`,
        [u.id, name, bytes, f.type],
      );
    } else {
      await exec(`update commerce.users set full_name = $2, updated_at = now() where id = $1`, [u.id, name]);
    }
    revalidatePath('/prefs');
    revalidatePath('/home');
    revalidatePath('/', 'layout');
    return { ok: true, message: hasPhoto ? 'اتحفظ الاسم والصورة.' : 'اتحفظ الاسم.' };
  } catch {
    return { ok: false, message: 'مقدرناش نحفظ. جرّب تاني.' };
  }
}

/** كلمة المرور: the old one has to be right, and the other devices get closed. */
export async function changePassword(_prev: Act | null, form: FormData): Promise<Act> {
  const u = await me();
  const current = String(form.get('current') ?? '');
  const next = String(form.get('next') ?? '');
  const again = String(form.get('again') ?? '');

  if (!current || !next) return { ok: false, message: 'اكتب كلمة المرور الحالية والجديدة.' };
  if (next !== again) return { ok: false, message: 'كلمتين المرور الجداد مش زي بعض.' };
  const bad = passwordProblem(next);
  if (bad) return { ok: false, message: bad };

  const row = await one<{ password_hash: string }>(`select password_hash from commerce.users where id = $1`, [u.id]);
  if (!row || !(await verifyPassword(current, row.password_hash))) {
    return { ok: false, message: 'كلمة المرور الحالية غلط.' };
  }
  try {
    const hash = await hashPassword(next);
    await exec(`update commerce.users set password_hash = $2, must_change_password = false, updated_at = now() where id = $1`, [u.id, hash]);
    // Every other device goes out; this one stays signed in.
    const jar = await cookies();
    const mine = jar.get(SESSION_COOKIE)?.value ?? '';
    await exec(`update commerce.sessions set revoked_at = now() where user_id = $1 and token_hash <> $2 and revoked_at is null`, [u.id, sha256(mine)]);
    return { ok: true, message: 'اتغيرت كلمة المرور، والأجهزة التانية خرجت.' };
  } catch {
    return { ok: false, message: 'مقدرناش نغير كلمة المرور. جرّب تاني.' };
  }
}

/** الوضع الليلي: the choice is stored against the account and set before the next paint. */
export async function setTheme(_prev: Act | null, form: FormData): Promise<Act> {
  const u = await me();
  const want = String(form.get('theme') ?? '') === 'light' ? 'light' : 'dark';
  const jar = await cookies();
  jar.set('c1_theme', want, { path: '/', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' });
  try {
    await exec(
      `insert into commerce.settings (key, value, updated_at) values ($1, $2::jsonb, now())
       on conflict (key) do update set value = excluded.value, updated_at = now()`,
      [`sanad.theme.${u.id}`, JSON.stringify(want)],
    );
  } catch {
    return { ok: false, message: 'مقدرناش نحفظ الاختيار.' };
  }
  revalidatePath('/prefs');
  return { ok: true, message: want === 'light' ? 'بقى فاتح.' : 'بقى غامق.' };
}

/** تسجيل خروج: the session row is revoked, not just the cookie dropped. */
export async function signOut(): Promise<void> {
  await destroySession();
  redirect('/');
}
