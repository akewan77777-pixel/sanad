import { guardManage } from '@/lib/manage/guard';
import { AdminShell } from '@/components/sanad-admin/shell';
import { AdminPerms } from '@/components/sanad-admin/admin-perms';
import { listAdmins } from '@/lib/manage/data';
import { permsOf, who } from '@/lib/manage/perms';
import { ar } from '@/lib/manage/ar';

export const dynamic = 'force-dynamic';

/** الأدمن — the top admin, and the switches that decide what a lower one can touch. */
export default async function Page() {
  await guardManage();
  const me = await who();
  const admins = await listAdmins();
  const owner = admins.filter((a) => a.is_owner);
  const lower = admins.filter((a) => !a.is_owner);
  const withPerms = await Promise.all(lower.map(async (a) => ({ ...a, perms: await permsOf(a.id, false) })));

  return (
    <AdminShell active="الأدمن">
      <h1 className="sx-title">الأدمن</h1>
      <p className="sx-sub">الأدمن الأعلى هو صاحب المنصة وكل حاجة مفتوحة له. الأدمن الأصغر بياخد اللي تفتحه له بس، والسيرفر بيرفض الباقي.</p>

      <div className="sx-section">
        <p className="sx-label">الأدمن الأعلى</p>
        <div className="sx-panel mt-2">
          {owner.map((a) => (
            <div key={a.id} className="sx-row">
              <span className="sx-dot" aria-hidden />
              <div className="grow">
                <p className="sx-name">{a.name}</p>
                <p className="sx-meta">{a.handle} · كل الصلاحيات</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="sx-section">
        <p className="sx-label">أدمن أصغر ({ar(withPerms.length)})</p>
        <div className="sx-panel mt-2">
          {withPerms.length === 0 ? (
            <div className="sx-empty"><p>مفيش أدمن أصغر لسه.</p></div>
          ) : me?.owner ? (
            withPerms.map((a) => <AdminPerms key={a.id} id={a.id} name={a.name} handle={a.handle} perms={a.perms} />)
          ) : (
            <div className="sx-empty"><p>الصلاحيات بيظبطها الأدمن الأعلى بس.</p></div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
