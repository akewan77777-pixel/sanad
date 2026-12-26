import { one } from './db';

/**
 * The first owner.
 *
 * Every admin in this app is made by an existing owner from /admin/settings, so
 * a brand-new database has nobody who can sign in as one: the door opens for
 * students and there is no way in for whoever runs the place. This counts the
 * admins so the app can offer exactly one way to create the first one, and take
 * that offer away the moment it exists.
 */
export async function adminCount(): Promise<number> {
  const row = await one<{ n: string }>(
    `select count(*)::text as n from commerce.users where role = 'admin'`,
  ).catch(() => null);
  return Number(row?.n ?? 0);
}

/** True while the database has no admin at all: the only state where setup is allowed. */
export async function needsFirstOwner(): Promise<boolean> {
  return (await adminCount()) === 0;
}
