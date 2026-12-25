import { one } from './db';

/**
 * What a limited admin is allowed to touch. The owner always has everything and
 * nobody can take it away; a limited admin's permissions live in
 * commerce.settings under admin.<userId>.perms so the users table keeps its shape.
 */
import { ALL_PERMS, NO_PERMS, PERM_LABELS, type AdminPerms } from './admin-perms-shared';
export { ALL_PERMS, NO_PERMS, PERM_LABELS };
export type { AdminPerms };

const key = (userId: string) => `admin.${userId}.perms`;

export async function getAdminPerms(userId: string, scope: string | null): Promise<AdminPerms> {
  if (scope === 'owner') return ALL_PERMS;
  const row = await one<{ value: unknown }>(`select value from commerce.settings where key = $1`, [key(userId)]);
  if (!row) {
    // an admin created before permissions existed keeps the old limited scope
    return { ...NO_PERMS, materials: true, exams: true };
  }
  const v = (row.value ?? {}) as Partial<AdminPerms>;
  return {
    materials: Boolean(v.materials),
    exams: Boolean(v.exams),
    students: Boolean(v.students),
    reports: Boolean(v.reports),
    attempts: Boolean(v.attempts),
  };
}

export async function setAdminPerms(userId: string, perms: AdminPerms) {
  const { exec } = await import('./db');
  await exec(
    `insert into commerce.settings (key, value, updated_at) values ($1, $2::jsonb, now())
     on conflict (key) do update set value = excluded.value, updated_at = now()`,
    [key(userId), JSON.stringify(perms)],
  );
}

/**
 * للـAPI routes: بيرجّع true/false بدل ما يعمل redirect.
 * الأدمن الأعلى دايمًا true؛ الأدمن المحدود حسب صلاحيته.
 */
export async function adminCan(
  user: { id: string; admin_scope?: string | null } | null,
  area: keyof AdminPerms,
): Promise<boolean> {
  if (!user) return false;
  if (user.admin_scope === 'owner') return true;
  const perms = await getAdminPerms(user.id, user.admin_scope ?? null);
  return Boolean(perms[area]);
}
