import { Pool } from 'pg';
import { cookies } from 'next/headers';
import { createHash } from 'node:crypto';

/**
 * سند · permissions.
 *
 * The check lives here, next to the data, and every action calls it before it
 * touches a row. A hidden button is not a permission: a lower admin who types the
 * URL or posts the form gets the same refusal as one who never saw the link.
 *
 * Where it is stored: commerce.settings under 'sanad.perm.<userId>' - سند's own
 * key namespace, so it cannot collide with anything the old panel wrote.
 */
export type Perm = 'materials' | 'students' | 'exams';
export type Perms = Record<Perm, boolean>;

const ALL: Perms = { materials: true, students: true, exams: true };
const NONE: Perms = { materials: false, students: false, exams: false };

const g = globalThis as unknown as { __sxpool2?: Pool };
const pool =
  g.__sxpool2 ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
    max: 2,
    idleTimeoutMillis: 20_000,
    connectionTimeoutMillis: 12_000,
  });
if (!g.__sxpool2) g.__sxpool2 = pool;

export type Who = { id: string; name: string; owner: boolean };

export async function who(): Promise<Who | null> {
  const token = (await cookies()).get('c1_session')?.value;
  if (!token) return null;
  const hash = createHash('sha256').update(token).digest('hex');
  const res = await pool
    .query(
      `select u.id, u.full_name, u.admin_scope
         from commerce.sessions s join commerce.users u on u.id = s.user_id
        where s.token_hash = $1 and s.revoked_at is null and s.expires_at > now()
          and u.is_active and u.role = 'admin'`,
      [hash],
    )
    .catch(() => null);
  const row = res?.rows?.[0];
  if (!row) return null;
  return { id: row.id as string, name: row.full_name as string, owner: row.admin_scope === 'owner' };
}

export async function permsOf(userId: string, isOwner: boolean): Promise<Perms> {
  if (isOwner) return ALL;
  const res = await pool
    .query(`select value from commerce.settings where key = $1`, [`sanad.perm.${userId}`])
    .catch(() => null);
  const v = (res?.rows?.[0]?.value ?? {}) as Partial<Perms>;
  return { materials: !!v.materials, students: !!v.students, exams: !!v.exams };
}

export async function setPerms(userId: string, perms: Partial<Perms>): Promise<void> {
  const next: Perms = { ...NONE, ...perms };
  await pool.query(
    `insert into commerce.settings (key, value, updated_at) values ($1, $2::jsonb, now())
     on conflict (key) do update set value = excluded.value, updated_at = now()`,
    [`sanad.perm.${userId}`, JSON.stringify(next)],
  );
}

/** Throws unless the caller holds this permission. Server-side, every call. */
export async function requirePerm(perm: Perm): Promise<Who> {
  const me = await who();
  if (!me) throw new Error('unauthorized');
  if (me.owner) return me;
  const perms = await permsOf(me.id, false);
  if (!perms[perm]) throw new Error('forbidden');
  return me;
}
