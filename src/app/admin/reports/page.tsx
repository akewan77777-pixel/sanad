import { one, q } from '../../../lib/db';
import { requireOwner } from '../../../lib/session';
import { AdminHeading } from '../../../components/admin-ui';
import { MonthlyAttemptsChart } from '../../../components/charts/monthly-attempts';

export const dynamic = 'force-dynamic';

/** التقارير: كل الأرقام اللي كانت مزحومة في النظرة العامة، في صفحة لوحدها. */
export default async function AdminReports() {
  await requireOwner();

  const [perDay, grading, contentMix, monthly] = await Promise.all([
    q<{ day: string; n: string }>(
      `select to_char(d.day, 'YYYY-MM-DD') as day, coalesce(count(a.id), 0)::text as n
         from generate_series(current_date - interval '13 days', current_date, interval '1 day') as d(day)
         left join commerce.attempts a
           on coalesce(a.submitted_at, a.started_at) >= d.day
          and coalesce(a.submitted_at, a.started_at) < d.day + interval '1 day'
         left join commerce.users u on u.id = a.user_id
        where a.id is null or u.is_test = false
        group by d.day order by d.day`,
    ),
    one<{ graded: string; pending: string; open: string }>(
      `select
         (select count(*) from commerce.attempts a join commerce.users u on u.id=a.user_id where a.status = 'graded' and u.is_test = false)::text as graded,
         (select count(*) from commerce.attempts a join commerce.users u on u.id=a.user_id where a.status = 'submitted' and u.is_test = false)::text as pending,
         (select count(*) from commerce.attempts a join commerce.users u on u.id=a.user_id where a.status = 'in_progress' and u.is_test = false)::text as open`,
    ),
    one<{ with_content: string; empty: string; published: string }>(
      `select
         (select count(*) from commerce.subjects s where exists (select 1 from commerce.lessons l where l.subject_id = s.id and l.is_published)
            or exists (select 1 from commerce.materials m where m.subject_id = s.id and m.is_published)
            or exists (select 1 from commerce.exams e where e.subject_id = s.id and e.is_published))::text as with_content,
         (select count(*) from commerce.subjects s where not (exists (select 1 from commerce.lessons l where l.subject_id = s.id and l.is_published)
            or exists (select 1 from commerce.materials m where m.subject_id = s.id and m.is_published)
            or exists (select 1 from commerce.exams e where e.subject_id = s.id and e.is_published)))::text as empty,
         (select count(*) from commerce.subjects where is_published)::text as published`,
    ),
    q<{ month_key: string; n: string }>(
      `select to_char(d.month, 'YYYY-MM') as month_key, count(a.id)::text as n
         from generate_series(date_trunc('month', current_date) - interval '5 months', date_trunc('month', current_date), interval '1 month') as d(month)
         left join commerce.attempts a
           on coalesce(a.submitted_at, a.started_at) >= d.month
          and coalesce(a.submitted_at, a.started_at) < d.month + interval '1 month'
        group by d.month order by d.month`,
    ),
  ]);

  const g = grading ?? { graded: '0', pending: '0', open: '0' };
  const mix = contentMix ?? { with_content: '0', empty: '0', published: '0' };
  const maxPerDay = Math.max(1, ...perDay.map((d) => Number(d.n)));
  const monthLabel = (key: string) => new Intl.DateTimeFormat('ar-EG', { month: 'long' }).format(new Date(`${key}-01T12:00:00Z`));
  const monthlyRows = monthly.map((m) => ({ month: monthLabel(m.month_key), n: Number(m.n) }));
  const monthlyTotal = monthlyRows.reduce((sum, m) => sum + m.n, 0);
  const monthlyLast = [...monthlyRows].reverse().find((m) => m.n > 0)?.month ?? '';

  return (
    <div className="mx-auto max-w-[1100px]">
      <AdminHeading title="التقارير" subtitle="الحركة اليومية والشهرية وحالة التصحيح — كلها من الداتابيز." />

      <section className="mt-6">
        <MonthlyAttemptsChart data={monthlyRows} total={monthlyTotal} lastMonth={monthlyLast} />
      </section>

      <section className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="glass rounded-[24px] p-4">
          <h2 className="text-[12px] tracking-[0.16em] text-ivory/45">المحاولات آخر ١٤ يوم</h2>
          <div className="mt-4 flex h-32 items-end gap-1.5">
            {perDay.map((d) => (
              <div key={d.day} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
                <span className="num text-[9px] leading-none text-ivory/40">{Number(d.n) || ''}</span>
                <div
                  className="w-full rounded-t-md bg-gradient-to-t from-lavender/40 to-lavender"
                  style={{ height: `${Math.max(Number(d.n) > 0 ? 8 : 2, Math.round((Number(d.n) / maxPerDay) * 92))}px` }}
                  title={`${d.day}: ${d.n}`}
                />
                <span className="num text-[8.5px] leading-none text-ivory/30">{d.day.slice(8)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="glass rounded-[24px] p-4">
          <h2 className="text-[12px] tracking-[0.16em] text-ivory/45">حالة التصحيح والمحتوى</h2>
          <ul className="mt-4 space-y-3">
            {[
              { label: 'مصححة', value: Number(g.graded), tone: 'bg-emerald-400/70' },
              { label: 'بانتظار التصحيح', value: Number(g.pending), tone: 'bg-amber-400/70' },
              { label: 'محاولات مفتوحة', value: Number(g.open), tone: 'bg-lavender/60' },
            ].map((row) => {
              const total = Math.max(1, Number(g.graded) + Number(g.pending) + Number(g.open));
              return (
                <li key={row.label}>
                  <div className="flex items-center justify-between text-[11px] text-ivory/60">
                    <span>{row.label}</span>
                    <span className="num">{row.value}</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-tint/[0.06]">
                    <div className={`h-full rounded-full ${row.tone}`} style={{ width: `${Math.round((row.value / total) * 100)}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="num mt-4 text-[11px] text-ivory/45">
            مواد فيها محتوى منشور: {Number(mix.with_content)} · مواد فاضية: {Number(mix.empty)} · منشورة للطلاب: {Number(mix.published)}
          </p>
        </div>
      </section>
    </div>
  );
}
