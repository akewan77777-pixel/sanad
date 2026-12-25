import { one, q } from '../../../lib/db';
import { requireOwner } from '../../../lib/session';
import { getAdminPerms } from '../../../lib/admin-perms';
import { formatDateTime } from '../../../lib/format';
import { createAdminWithPerms, removeAdmin, updateAdminPerms } from './actions';
import { AdminPermsForm, CreateAdminForm, RemoveAdminButton } from '../../../components/admin/perms-form';

export const dynamic = 'force-dynamic';

type AdminRow = {
  id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  admin_scope: string | null;
  last_login_at: string | null;
};

export default async function AdminsPage() {
  const me = await requireOwner();

  const admins = await q<AdminRow>(
    `select id, full_name, phone, email, admin_scope, last_login_at::text as last_login_at
       from commerce.users
      where role = 'admin'
      order by (admin_scope = 'owner') desc, created_at asc`,
  );

  const perms = new Map<string, Awaited<ReturnType<typeof getAdminPerms>>>();
  for (const a of admins) perms.set(a.id, await getAdminPerms(a.id, a.admin_scope));

  // the last 20 things each admin did, newest first
  const actions = await q<{ actor_id: string | null; action: string; entity: string | null; created_at: string }>(
    `select actor_id, action, entity, created_at::text as created_at
       from (
         select actor_id, action, entity, created_at,
                row_number() over (partition by actor_id order by created_at desc) as rn
           from commerce.audit_log
          where actor_id = any($1::uuid[])
       ) t
      where rn <= 20
      order by created_at desc`,
    [admins.map((a) => a.id)],
  );
  const byAdmin = new Map<string, typeof actions>();
  for (const row of actions) {
    if (!row.actor_id) continue;
    const list = byAdmin.get(row.actor_id) ?? [];
    list.push(row);
    byAdmin.set(row.actor_id, list);
  }

  const label: Record<string, string> = {
    'auth.login': 'دخول',
    'auth.login_otp': 'دخول بكود',
    'admin.exam_created': 'أنشأ اختبار',
    'admin.exam_updated': 'عدّل اختبار',
    'admin.exam_deleted': 'حذف اختبار',
    'admin.answer_key_changed': 'غيّر مفتاح إجابة',
    'admin.material_published': 'نشر مادة',
    'admin.limited_admin_created': 'ضاف أدمن',
    'admin.created_with_perms': 'ضاف أدمن بصلاحيات',
    'admin.perms_changed': 'عدّل صلاحيات أدمن',
    'admin.removed': 'مسح أدمن',
    'admin.student_created': 'ضاف طالب',
  };

  return (
    <div className="mx-auto max-w-[960px]">
      <header className="mb-5">
        <p className="text-[11px] tracking-[0.18em] text-lime-ink/70">الفريق</p>
        <h1 className="mt-1 font-display text-[24px] font-black text-ivory">الأدمنز</h1>
        <p className="mt-1.5 text-[12px] leading-6 text-ivory/55">
          حسابك انت الأدمن الأعلى — مفيش حد يقدر يشيله أو يغيّر صلاحياته. الأدمن التاني بياخد اللي تختاره بس.
        </p>
      </header>

      <ul className="space-y-3">
        {admins.map((a) => {
          const p = perms.get(a.id)!;
          const owner = a.admin_scope === 'owner';
          const mine = a.id === me.id;
          const list = byAdmin.get(a.id) ?? [];
          return (
            <li key={a.id} className="rounded-[24px] border border-tint/12 bg-tint/[0.03] p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <p className="text-[14px] font-semibold text-ivory">
                    {a.full_name}
                    {mine ? <span className="ms-2 text-[10.5px] text-lime-ink">(انت)</span> : null}
                    {owner ? <span className="ms-2 rounded-full bg-lime/15 px-2 py-0.5 text-[10px] text-lime-ink">أدمن أعلى</span> : null}
                  </p>
                  <p className="num mt-1 text-[11px] text-ivory/45" dir="ltr">
                    {a.phone ?? a.email ?? '—'}
                  </p>
                </div>
                <p className="text-[10.5px] text-ivory/40">
                  آخر دخول: {a.last_login_at ? formatDateTime(a.last_login_at) : 'لسه ما دخلش'}
                </p>
              </div>

              {owner ? (
                <p className="mt-2 text-[11px] text-ivory/45">صلاحيات كاملة وثابتة.</p>
              ) : (
                <AdminPermsForm id={a.id} initial={p} save={updateAdminPerms} />
              )}

              <details className="mt-3">
                <summary className="cursor-pointer text-[11px] text-ivory/50">آخر {list.length} حركة</summary>
                {list.length === 0 ? (
                  <p className="mt-2 text-[11px] text-ivory/35">مفيش حركات مسجّلة.</p>
                ) : (
                  <ul className="mt-2 space-y-1">
                    {list.map((row, i) => (
                      <li key={`${a.id}-${i}`} className="text-[10.5px] leading-6 text-ivory/45">
                        <span className="num text-ivory/30" dir="ltr">{formatDateTime(row.created_at)}</span> · {label[row.action] ?? row.action}
                        {row.entity ? ` · ${row.entity}` : ''}
                      </li>
                    ))}
                  </ul>
                )}
              </details>

              {!owner && !mine ? <RemoveAdminButton id={a.id} name={a.full_name} remove={removeAdmin} /> : null}
            </li>
          );
        })}
      </ul>

      <section className="mt-6 rounded-[24px] border border-tint/12 bg-tint/[0.03] p-4">
        <h2 className="text-[14px] font-semibold text-ivory">ضيف أدمن</h2>
        <p className="mt-1 text-[11px] leading-6 text-ivory/50">اختار الصلاحيات بنفسك — مفيش حاجة متعلمة من الأول.</p>
        <CreateAdminForm create={createAdminWithPerms} />
      </section>
    </div>
  );
}
