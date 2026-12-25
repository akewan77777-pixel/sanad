'use server';

import { revalidatePath } from 'next/cache';
import { exec, one } from '../../../lib/db';
import { requireOwner } from '../../../lib/session';
import { hashPassword, passwordProblem } from '../../../lib/auth';
import { logAudit } from '../../../lib/audit';
import { setAdminPerms, type AdminPerms } from '../../../lib/admin-perms';

function readPerms(fd: FormData): AdminPerms {
  return {
    materials: fd.get('perm_materials') === 'on',
    exams: fd.get('perm_exams') === 'on',
    students: fd.get('perm_students') === 'on',
    reports: fd.get('perm_reports') === 'on',
    attempts: fd.get('perm_attempts') === 'on',
  };
}

/** The owner adds an admin with exactly the boxes he ticked — nothing is on by default. */
export async function createAdminWithPerms(fd: FormData): Promise<{ ok: boolean; error?: string }> {
  const owner = await requireOwner();
  const rawPhone = String(fd.get('phone') ?? '').replace(/\D/g, '').trim();
  const phone = rawPhone.startsWith('20') ? `0${rawPhone.slice(2)}` : rawPhone;
  const name = String(fd.get('fullName') ?? '').trim().slice(0, 120);
  const temp = String(fd.get('tempPassword') ?? '').trim();
  if (!/^01[0125]\d{8}$/.test(phone)) return { ok: false, error: 'رقم الموبايل مش صح (01xxxxxxxxx).' };
  if (!name) return { ok: false, error: 'اكتب اسم الأدمن.' };
  if (passwordProblem(temp)) return { ok: false, error: 'كلمة المرور المؤقتة لازم ٨ حروف على الأقل وفيه حرف ورقم.' };
  const exists = await one<{ id: string }>(`select id from commerce.users where phone = $1`, [phone]);
  if (exists) return { ok: false, error: 'في حساب مسجل بالرقم ده بالفعل.' };
  const hash = await hashPassword(temp);
  const row = await one<{ id: string }>(
    `insert into commerce.users (phone, full_name, role, admin_scope, password_hash, must_change_password)
     values ($1,$2,'admin','content',$3,true) returning id`,
    [phone, name, hash],
  );
  if (row?.id) await setAdminPerms(row.id, readPerms(fd));
  await logAudit({
    actorId: owner.id,
    actorPhone: owner.phone,
    action: 'admin.created_with_perms',
    entity: 'user',
    entityId: row?.id,
    meta: { phone, ...readPerms(fd) },
  });
  revalidatePath('/admin/admins');
  return { ok: true };
}

/** Remove an admin's account access. His actions stay in the log, the account itself stays too. */
export async function removeAdmin(fd: FormData): Promise<{ ok: boolean; error?: string }> {
  const owner = await requireOwner();
  const id = String(fd.get('id') ?? '');
  if (!id) return { ok: false, error: 'مفيش أدمن محدد.' };
  if (id === owner.id) return { ok: false, error: 'مش ممكن تمسح حسابك.' };
  const target = await one<{ admin_scope: string | null; full_name: string; phone: string | null }>(
    `select admin_scope, full_name, phone from commerce.users where id = $1 and role = 'admin'`,
    [id],
  );
  if (!target) return { ok: false, error: 'الأدمن ده مش موجود.' };
  if (target.admin_scope === 'owner') return { ok: false, error: 'الأدمن الأعلى مش بيتمسح.' };
  await exec(`update commerce.users set role = 'student', admin_scope = null, is_active = true, updated_at = now() where id = $1`, [id]);
  await setAdminPerms(id, { materials: false, exams: false, students: false, reports: false, attempts: false });
  await logAudit({
    actorId: owner.id,
    actorPhone: owner.phone,
    action: 'admin.removed',
    entity: 'user',
    entityId: id,
    meta: { name: target.full_name, phone: target.phone },
  });
  revalidatePath('/admin/admins');
  return { ok: true };
}

/** Change the boxes of an existing admin. The owner's own permissions are never editable. */
export async function updateAdminPerms(fd: FormData): Promise<{ ok: boolean; error?: string }> {
  const owner = await requireOwner();
  const id = String(fd.get('id') ?? '');
  if (!id) return { ok: false, error: 'مفيش أدمن محدد.' };
  if (id === owner.id) return { ok: false, error: 'صلاحياتك انت ثابتة ومش بتتغير.' };
  const target = await one<{ admin_scope: string | null }>(`select admin_scope from commerce.users where id = $1`, [id]);
  if (!target) return { ok: false, error: 'الأدمن ده مش موجود.' };
  if (target.admin_scope === 'owner') return { ok: false, error: 'الأدمن الأعلى مش بيتغير.' };
  const perms = readPerms(fd);
  await setAdminPerms(id, perms);
  await logAudit({ actorId: owner.id, actorPhone: owner.phone, action: 'admin.perms_changed', entity: 'user', entityId: id, meta: perms });
  revalidatePath('/admin/admins');
  return { ok: true };
}
