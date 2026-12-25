import { q } from '../../../lib/db';
import { requireOwner } from '../../../lib/session';
import { AdminHeading } from '../../../components/admin-ui';
import { formatDateTime } from '../../../lib/format';

export const dynamic = 'force-dynamic';

type Row = { id: string; message: string; path: string | null; user_agent: string | null; created_at: string };

/** أخطاء المتصفح اللي وصلت من الطلاب — سكربت صغير عندنا بدل Sentry. */
export default async function AdminErrors() {
  await requireOwner();
  const rows = await q<Row>(
    `select id, message, path, user_agent, created_at::text as created_at
       from commerce.client_errors order by created_at desc limit 80`,
  );
  const total = await q<{ n: string }>(`select count(*)::text as n from commerce.client_errors`);

  return (
    <div>
      <AdminHeading title="أخطاء المتصفح" subtitle={`${total[0]?.n ?? 0} خطأ متسجل — أحدث ٨٠.`} />
      {rows.length === 0 ? (
        <p className="glass rounded-[22px] px-5 py-6 text-center text-[12.5px] text-ivory/55">
          مفيش أخطاء متسجلة. تمام.
        </p>
      ) : (
        <ul className="mt-4 space-y-2">
          {rows.map((r) => (
            <li key={r.id} className="glass rounded-[18px] px-4 py-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-[12.5px] font-semibold text-ivory">{r.message}</p>
                <span className="num text-[10.5px] text-ivory/40">{formatDateTime(r.created_at)}</span>
              </div>
              <p className="mt-1 text-[11px] text-ivory/45">
                {r.path ?? '—'}
                {r.user_agent ? ` · ${r.user_agent.slice(0, 70)}` : ''}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
