import { cookies } from 'next/headers';
import { tagErrorScope } from './sentry-scope';
import { redirect } from 'next/navigation';
import { exec, one } from './db';
import { newToken, sha256 } from './auth';

export const SESSION_COOKIE = 'c1_session';

export type SessionUser = {
  id: string;
  phone: string | null;
  email?: string | null;
  full_name: string;
  role: 'student' | 'admin';
  /** For admins: 'owner' has the whole panel, 'content' can only add videos, files and exams. */
  admin_scope: 'owner' | 'content' | null;
  must_change_password: boolean;
};

export async function createSession(userId: string, opts: { userAgent?: string; ip?: string; remember: boolean }) {
  const token = newToken();
  // A student on a phone should not be thrown out every day: an unticked
  // «تذكّرني» still keeps the session for a week, and a ticked one for a month.
  const hours = opts.remember ? 24 * 30 : 24 * 7;
  await exec(
    `insert into commerce.sessions (user_id, token_hash, user_agent, ip, expires_at)
     values ($1, $2, $3, $4, now() + ($5 || ' hours')::interval)`,
    [userId, sha256(token), opts.userAgent ?? null, opts.ip ?? null, String(hours)],
  );
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    // always a persistent cookie: a session cookie disappears when the phone
    // closes the app, which reads to the student as being logged out
    maxAge: 60 * 60 * hours,
  });
  return token;
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    await exec(`update commerce.sessions set revoked_at = now() where token_hash = $1`, [sha256(token)]);
  }
  jar.delete(SESSION_COOKIE);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const row = await one<SessionUser>(
    `select u.id, u.phone, u.email, u.full_name, u.role, u.admin_scope, u.must_change_password, s.last_seen_at
       from commerce.sessions s
       join commerce.users u on u.id = s.user_id
      where s.token_hash = $1 and s.revoked_at is null and s.expires_at > now() and u.is_active
      limit 1`,
    [sha256(token)],
  );
  if (!row) return null;
  // Every authenticated page, route handler and server action passes through
  // here, so this is where admin vs student gets stamped on Sentry events.
  tagErrorScope(row.role, row.id);
  // «آخر نشاط» stays honest, but only a stale session pays for the write: the
  // timestamp comes back with the lookup, so the common request does one query.
  const seen = (row as SessionUser & { last_seen_at?: string }).last_seen_at;
  if (!seen || Date.now() - new Date(seen).getTime() > 2 * 60 * 1000) {
    void exec(`update commerce.sessions set last_seen_at = now() where token_hash = $1`, [sha256(token)]).catch(() => null);
  }
  return row;
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect('/');
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect('/');
  if (user.role !== 'admin') redirect('/home');
  return user;
}

/**
 * Owner, or a limited admin who was explicitly given this area. Used by the
 * screens a limited admin can be granted (students, reports, attempts) so the toggles on
 * the admins screen actually mean something.
 */
export async function requirePerm(area: keyof import('./admin-perms-shared').AdminPerms): Promise<SessionUser> {
  const user = await requireAdmin();
  if (user.admin_scope === 'owner') return user;
  const { getAdminPerms } = await import('./admin-perms');
  const perms = await getAdminPerms(user.id, user.admin_scope);
  if (!perms[area]) redirect('/admin');
  return user;
}

/** The owner: the only admin who can touch students, settings, announcements, the audit log and other admins. */
export async function requireOwner(): Promise<SessionUser> {
  const user = await requireAdmin();
  if (user.admin_scope !== 'owner') redirect('/admin');
  return user;
}
