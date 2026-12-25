'use server';

import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { requireOwner, SESSION_COOKIE } from '../../../lib/session';
import { exec, one, q } from '../../../lib/db';
import { setSetting } from '../../../lib/settings';
import { logAudit } from '../../../lib/audit';
import { hashPassword, passwordProblem, sha256, verifyPassword } from '../../../lib/auth';
import { temporaryPassword } from '../../../lib/telegram-register';
import { queueCredentials } from '../../../lib/telegram-deliver';

export async function toggleAiAction(enabled: boolean) {
  const admin = await requireOwner();
  await setSetting('ai', { enabled: Boolean(enabled) });
  await logAudit({
    actorId: admin.id,
    actorPhone: admin.phone,
    action: enabled ? 'ai.enabled' : 'ai.disabled',
    entity: 'settings',
    entityId: 'ai',
  }).catch(() => null);
  revalidatePath('/admin/settings');
  revalidatePath('/', 'layout');
  return { ok: true, enabled: Boolean(enabled) };
}

/* ---------------- notification switches ---------------- */

const NOTIFY_KINDS = ['signup', 'exam_finished', 'question_report', 'publish'] as const;
export type NotifyKind = (typeof NOTIFY_KINDS)[number];

export async function setNotificationAction(kind: string, enabled: boolean) {
  const admin = await requireOwner();
  if (!NOTIFY_KINDS.includes(kind as NotifyKind)) return { ok: false };
  const current = await one<{ value: Record<string, boolean> }>(`select value from commerce.settings where key = 'notifications'`);
  const next = { ...(current?.value ?? {}), [kind]: Boolean(enabled) };
  await setSetting('notifications', next);
  await logAudit({
    actorId: admin.id,
    actorPhone: admin.phone,
    action: enabled ? 'admin.notification_on' : 'admin.notification_off',
    entity: 'settings',
    entityId: `notifications.${kind}`,
  }).catch(() => null);
  revalidatePath('/admin/settings');
  return { ok: true, enabled: Boolean(enabled) };
}

/* ---------------- students, from one search box ---------------- */

export type QuickStudent = {
  id: string;
  full_name: string;
  phone: string;
  student_code: string | null;
  section: string | null;
  is_active: boolean;
  is_test: boolean;
  attempts: number;
  last_login_at: string | null;
};

export async function searchStudentsAction(term: string): Promise<QuickStudent[]> {
  await requireOwner();
  const needle = String(term ?? '').trim().slice(0, 60);
  const rows = await q<{
    id: string;
    full_name: string;
    phone: string;
    student_code: string | null;
    section: string | null;
    is_active: boolean;
    is_test: boolean;
    attempts: string;
    last_login_at: string | null;
  }>(
    `select u.id, u.full_name, u.phone, u.student_code, u.section, u.is_active, u.is_test,
            to_char(u.last_login_at, 'YYYY-MM-DD HH24:MI') as last_login_at,
            (select count(*) from commerce.attempts a where a.user_id = u.id)::text as attempts
       from commerce.users u
      where u.role = 'student'
        and ($1 = '' or u.phone like '%' || $1 || '%' or u.full_name ilike '%' || $1 || '%' or coalesce(u.student_code, '') ilike '%' || $1 || '%')
      order by u.created_at desc
      limit 12`,
    [needle],
  );
  return rows.map((r) => ({ ...r, attempts: Number(r.attempts) }));
}

export async function resetStudentAttemptsAction(id: string) {
  const admin = await requireOwner();
  const student = await one<{ id: string; full_name: string; role: string }>(
    `select id, full_name, role from commerce.users where id = $1`,
    [id],
  );
  if (!student || student.role !== 'student') return { ok: false, message: 'الطالب مش موجود.' };
  const answers = await exec(`delete from commerce.answers where attempt_id in (select id from commerce.attempts where user_id = $1)`, [id]);
  const attempts = await exec(`delete from commerce.attempts where user_id = $1`, [id]);
  await logAudit({
    actorId: admin.id,
    actorPhone: admin.phone,
    action: 'admin.student_attempts_reset',
    entity: 'user',
    entityId: id,
    meta: { attempts, answers },
  }).catch(() => null);
  revalidatePath('/admin/settings');
  revalidatePath('/admin/students');
  return { ok: true, attempts, answers };
}

export async function newStudentPasswordAction(id: string) {
  const admin = await requireOwner();
  const student = await one<{ id: string; role: string; phone: string; full_name: string }>(
    `select id, role, phone, full_name from commerce.users where id = $1`,
    [id],
  );
  if (!student || student.role !== 'student') return { ok: false as const, message: 'الطالب مش موجود.' };
  const temp = temporaryPassword();
  const hash = await hashPassword(temp);
  await exec(`update commerce.users set password_hash = $2, must_change_password = true, updated_at = now() where id = $1`, [id, hash]);
  await exec(`update commerce.sessions set revoked_at = now() where user_id = $1 and revoked_at is null`, [id]);
  await queueCredentials(student.phone, student.full_name, temp).catch(() => null);
  await logAudit({ actorId: admin.id, actorPhone: admin.phone, action: 'admin.student_password_reset', entity: 'user', entityId: id }).catch(() => null);
  revalidatePath('/admin/settings');
  return { ok: true as const, password: temp };
}

export async function setStudentActiveAction(id: string, active: boolean) {
  const admin = await requireOwner();
  await exec(`update commerce.users set is_active = $2, updated_at = now() where id = $1 and role = 'student'`, [id, Boolean(active)]);
  await logAudit({
    actorId: admin.id,
    actorPhone: admin.phone,
    action: active ? 'admin.student_enabled' : 'admin.student_disabled',
    entity: 'user',
    entityId: id,
  }).catch(() => null);
  revalidatePath('/admin/settings');
  revalidatePath('/admin/students');
  return { ok: true, active: Boolean(active) };
}

/* ---------------- the admin's own account ---------------- */

export async function changeOwnPasswordAction(fd: FormData) {
  const admin = await requireOwner();
  const current = String(fd.get('currentPassword') ?? '');
  const next = String(fd.get('newPassword') ?? '');
  const again = String(fd.get('confirmPassword') ?? '');
  const problem = passwordProblem(next);
  if (problem) return { ok: false, message: problem };
  if (next !== again) return { ok: false, message: 'كلمتين المرور الجداد مش زي بعض.' };
  const row = await one<{ password_hash: string }>(`select password_hash from commerce.users where id = $1`, [admin.id]);
  if (!row || !(await verifyPassword(current, row.password_hash))) {
    return { ok: false, message: 'كلمة المرور الحالية غلط.' };
  }
  const hash = await hashPassword(next);
  await exec(`update commerce.users set password_hash = $2, must_change_password = false, updated_at = now() where id = $1`, [admin.id, hash]);
  await logAudit({ actorId: admin.id, actorPhone: admin.phone, action: 'admin.password_changed', entity: 'user', entityId: admin.id }).catch(() => null);
  revalidatePath('/admin/settings');
  return { ok: true, message: 'كلمة المرور اتغيّرت.' };
}

export async function signOutEverywhereAction() {
  const admin = await requireOwner();
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  const revoked = await exec(
    `update commerce.sessions set revoked_at = now()
      where user_id = $1 and revoked_at is null and ($2::text is null or token_hash <> $2)`,
    [admin.id, token ? sha256(token) : null],
  );
  await logAudit({ actorId: admin.id, actorPhone: admin.phone, action: 'admin.sessions_revoked', entity: 'user', entityId: admin.id, meta: { revoked } }).catch(() => null);
  revalidatePath('/admin/settings');
  return { ok: true, revoked };
}

/* ---------------- storage ---------------- */

export type StorageStats = {
  total_bytes: number;
  materials_bytes: number;
  images_bytes: number;
  staging_bytes: number;
  staging_chunks: number;
  materials: { id: string; title: string; subject: string; bytes: number; created_at: string }[];
};

export async function storageStats(): Promise<StorageStats> {
  await requireOwner();
  const row = await one<{ mat: string; img: string; stage: string; chunks: string }>(
    `select
       (select coalesce(sum(octet_length(file_data)), 0) from commerce.materials)::text as mat,
       (select coalesce(sum(octet_length(image_data)), 0) from commerce.announcements)::text as img,
       (select coalesce(sum(octet_length(data)), 0) from commerce.upload_chunks)::text as stage,
       (select count(*) from commerce.upload_chunks)::text as chunks`,
  );
  const avatars = await one<{ n: string }>(
    `select coalesce(sum(coalesce(octet_length(avatar_data), 0) + coalesce(octet_length(cover_data), 0)), 0)::text as n from commerce.users`,
  );
  const files = await q<{ id: string; title: string; subject: string; bytes: string; created_at: string }>(
    `select m.id, m.title, s.name_ar as subject, coalesce(octet_length(m.file_data), 0)::text as bytes,
            to_char(m.created_at, 'YYYY-MM-DD') as created_at
       from commerce.materials m left join commerce.subjects s on s.id = m.subject_id
      order by m.created_at asc
      limit 6`,
  );
  const materialsBytes = Number(row?.mat ?? 0);
  const imagesBytes = Number(row?.img ?? 0) + Number(avatars?.n ?? 0);
  const stagingBytes = Number(row?.stage ?? 0);
  return {
    total_bytes: materialsBytes + imagesBytes + stagingBytes,
    materials_bytes: materialsBytes,
    images_bytes: imagesBytes,
    staging_bytes: stagingBytes,
    staging_chunks: Number(row?.chunks ?? 0),
    materials: files.map((f) => ({ ...f, bytes: Number(f.bytes) })),
  };
}

/** Upload staging is the only thing that can be thrown away safely: a finished file is in `materials`. */
export async function purgeStagingAction() {
  const admin = await requireOwner();
  const before = await one<{ bytes: string; n: string }>(
    `select coalesce(sum(octet_length(data)), 0)::text as bytes, count(*)::text as n from commerce.upload_chunks where created_at < now() - interval '1 hour'`,
  );
  const freed = await exec(`delete from commerce.upload_chunks where created_at < now() - interval '1 hour'`);
  await logAudit({
    actorId: admin.id,
    actorPhone: admin.phone,
    action: 'admin.staging_purged',
    entity: 'settings',
    entityId: 'storage',
    meta: { chunks: freed, bytes: Number(before?.bytes ?? 0) },
  }).catch(() => null);
  revalidatePath('/admin/settings');
}

/* ---------------- danger zone ---------------- */

export type TestAccount = {
  id: string;
  name: string;
  phone: string;
  attempts: number;
  answers: number;
  created_at: string;
};

/**
 * The test accounts the danger zone found, each with its own counts, so the
 * admin can keep one and remove another. Admins are never in this list.
 */
export async function testDataPreview(): Promise<{ accounts: TestAccount[] }> {
  await requireOwner();
  const rows = await q<{ id: string; name: string; phone: string; created_at: string; attempts: string; answers: string }>(
    `select u.id, u.full_name as name, u.phone, to_char(u.created_at, 'YYYY-MM-DD') as created_at,
            (select count(*) from commerce.attempts a where a.user_id = u.id)::text as attempts,
            (select count(*) from commerce.answers an
               join commerce.attempts a on a.id = an.attempt_id
              where a.user_id = u.id)::text as answers
       from commerce.users u
      where u.role = 'student' and u.is_test
      order by u.created_at asc`,
  );
  return {
    accounts: rows.map((r) => ({
      id: r.id,
      name: r.name,
      phone: r.phone,
      created_at: r.created_at,
      attempts: Number(r.attempts),
      answers: Number(r.answers),
    })),
  };
}

const WIPE_WORD = 'امسح';

/** Removes only the accounts the admin marked «امسح» — the rest stay exactly as they are. */
export async function purgeTestDataAction(fd: FormData) {
  const admin = await requireOwner();
  const word = String(fd.get('confirm') ?? '').trim();
  const sure = fd.get('sure') === 'on';
  if (word !== WIPE_WORD || !sure) {
    return { ok: false, message: `لازم تكتب «${WIPE_WORD}» وتعلّم على المربع.` };
  }
  let ids: string[] = [];
  try {
    const parsed = JSON.parse(String(fd.get('ids') ?? '[]'));
    ids = Array.isArray(parsed) ? parsed.map((v) => String(v)) : [];
  } catch {
    ids = [];
  }
  if (!ids.length) return { ok: false, message: 'مفيش حساب متعلّم «امسح».' };

  // the guard is the query itself: a marked id still has to be a test student
  const allowed = await q<{ id: string }>(
    `select id from commerce.users where id = any($1::uuid[]) and role = 'student' and is_test`,
    [ids],
  );
  const targets = allowed.map((r) => r.id);
  if (!targets.length) return { ok: false, message: 'مفيش حساب صالح في الاختيار.' };

  await exec(`update commerce.exams set created_by = null where created_by = any($1::uuid[])`, [targets]);
  await exec(`update commerce.materials set created_by = null where created_by = any($1::uuid[])`, [targets]);
  await exec(`update commerce.announcements set created_by = null where created_by = any($1::uuid[])`, [targets]);
  await exec(`update commerce.attempts set graded_by = null where graded_by = any($1::uuid[])`, [targets]);

  const answers = await exec(
    `delete from commerce.answers where attempt_id in (select id from commerce.attempts where user_id = any($1::uuid[]))`,
    [targets],
  );
  const attempts = await exec(`delete from commerce.attempts where user_id = any($1::uuid[])`, [targets]);
  for (const table of [
    'notifications', 'favorites', 'material_done', 'material_views', 'material_highlights',
    'page_notes', 'lesson_progress', 'exam_dates', 'push_subscriptions', 'passkeys', 'sessions', 'ai_messages',
  ]) {
    await exec(`delete from commerce.${table} where user_id = any($1::uuid[])`, [targets]).catch(() => null);
  }
  const removed = await exec(`delete from commerce.users where id = any($1::uuid[]) and role = 'student' and is_test`, [targets]);
  await logAudit({
    actorId: admin.id,
    actorPhone: admin.phone,
    action: 'admin.test_data_cleared',
    entity: 'settings',
    entityId: 'danger',
    meta: { removed, attempts, answers },
  }).catch(() => null);
  revalidatePath('/admin/settings');
  revalidatePath('/admin/students');
  revalidatePath('/admin');
  return { ok: true, removed, attempts, answers };
}

/* ---------------- the team: the owner and the limited admins ---------------- */

export async function createLimitedAdmin(fd: FormData) {
  const owner = await requireOwner();
  const rawPhone = String(fd.get('phone') ?? '').replace(/\D/g, '').trim();
  const phone = rawPhone.startsWith('20') ? `0${rawPhone.slice(2)}` : rawPhone;
  const name = String(fd.get('fullName') ?? '').trim().slice(0, 120);
  const temp = String(fd.get('tempPassword') ?? '').trim();
  if (!/^01[0125]\d{8}$/.test(phone)) return;
  if (!name) return;
  if (passwordProblem(temp)) return;
  const exists = await one<{ id: string }>(`select id from commerce.users where phone = $1`, [phone]);
  if (exists) return;
  const hash = await hashPassword(temp);
  await exec(
    `insert into commerce.users (phone, full_name, role, admin_scope, password_hash, must_change_password)
     values ($1,$2,'admin','content',$3,true)`,
    [phone, name, hash],
  );
  await logAudit({ actorId: owner.id, actorPhone: owner.phone, action: 'admin.limited_admin_created', entity: 'user', meta: { phone } });
  revalidatePath('/admin/settings');
}

/** Promote or demote an admin between the two scopes, or take the panel away entirely. */
export async function setAdminScope(fd: FormData) {
  const owner = await requireOwner();
  const id = String(fd.get('id') ?? '');
  const scope = String(fd.get('scope') ?? '');
  if (!id) return;
  if (id === owner.id) return; // the owner cannot demote himself
  if (scope === 'remove') {
    await exec(`update commerce.users set role = 'student', admin_scope = null, updated_at = now() where id = $1 and admin_scope <> 'owner'`, [id]);
  } else if (scope === 'content' || scope === 'owner') {
    await exec(`update commerce.users set role = 'admin', admin_scope = $2, updated_at = now() where id = $1 and admin_scope <> 'owner'`, [id, scope]);
  }
  await logAudit({ actorId: owner.id, actorPhone: owner.phone, action: 'admin.scope_changed', entity: 'user', entityId: id, meta: { scope } });
  revalidatePath('/admin/settings');
}
