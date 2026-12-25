import { requirePerm } from '../../../lib/session';
import { q } from '../../../lib/db';
import { AdminHeading } from '../../../components/admin-ui';
import { AuditLog } from '../../../components/admin/audit-log';
import { filterAuditAction } from './actions';

export const dynamic = 'force-dynamic';

export default async function AdminAudit({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requirePerm('reports');
  const { q: searchTerm } = await searchParams;
  const term = (searchTerm ?? '').slice(0, 80);
  const [rows, actors] = await Promise.all([
    filterAuditAction(term ? { term } : {}),
    q<{ id: string; name: string; phone: string }>(
      `select distinct a.actor_id::text as id, coalesce(u.full_name, 'غير معروف') as name,
              coalesce(a.actor_phone, '') as phone
         from commerce.audit_log a
         left join commerce.users u on u.id = a.actor_id
        where a.actor_id is not null
        order by name asc`,
    ),
  ]);

  const today = rows.filter((r) => new Date(r.created_at).toDateString() === new Date().toDateString()).length;

  return (
    <div className="mx-auto max-w-[1100px]">
      <AdminHeading
        title="سجل الإجراءات"
        subtitle="مين عمل إيه وامتى — الأحدث الأول."
      />
      <div className="mb-4 grid grid-cols-3 gap-2">
        {[
          { label: 'آخر 500 إجراء', value: rows.length },
          { label: 'النهارده', value: today },
          { label: 'مستخدمين', value: actors.length },
        ].map((s) => (
          <div key={s.label} className="glass rounded-[20px] px-3 py-2.5">
            <p className="text-[10px] text-ivory/40">{s.label}</p>
            <p className="num mt-1 text-[15px] font-black text-ivory">{s.value}</p>
          </div>
        ))}
      </div>
      <AuditLog initial={rows} actors={actors} initialTerm={term} />
    </div>
  );
}
