import Link from 'next/link';
import { q } from '../../../lib/db';
import { AdminHeading } from '../../../components/admin-ui';
import { formatDateTime } from '../../../lib/format';
import { requirePerm } from '../../../lib/session';

export const dynamic = 'force-dynamic';

type Filter = 'pending' | 'graded' | 'open' | 'all';

const TABS: { key: Filter; label: string; status: string | null }[] = [
  { key: 'pending', label: 'بانتظار التصحيح', status: 'submitted' },
  { key: 'graded', label: 'مصححة', status: 'graded' },
  { key: 'open', label: 'مفتوحة', status: 'in_progress' },
  { key: 'all', label: 'الكل', status: null },
];

export default async function AdminAttempts({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  await requirePerm('attempts');
  const { filter } = await searchParams;
  const active: Filter = (['pending', 'graded', 'open', 'all'] as const).includes((filter ?? '') as Filter)
    ? ((filter ?? 'pending') as Filter)
    : 'pending';
  const status = TABS.find((t) => t.key === active)?.status ?? null;

  const counts = await q<{ status: string; n: string }>(
    `select status, count(*)::text as n from commerce.attempts group by status`,
  );
  const byStatus = new Map(counts.map((c) => [c.status, Number(c.n)]));
  const countFor = (key: Filter) =>
    key === 'all'
      ? [...byStatus.values()].reduce((a, b) => a + b, 0)
      : byStatus.get(TABS.find((t) => t.key === key)!.status ?? '') ?? 0;

  const rows = await q<{
    id: string; student: string; phone: string; is_test: boolean; exam: string; exam_id: string;
    status: string; score: string | null; max_score: string | null; submitted_at: string | null;
    ungraded: string; answers: string;
  }>(
    `select a.id, u.full_name as student, u.phone, u.is_test, e.title as exam, e.id as exam_id, a.status,
            a.score::text as score, a.max_score::text as max_score, a.submitted_at::text as submitted_at,
            (select count(*) from commerce.answers an where an.attempt_id = a.id and an.points_awarded is null)::text as ungraded,
            (select count(*) from commerce.answers an where an.attempt_id = a.id)::text as answers
       from commerce.attempts a
       join commerce.users u on u.id = a.user_id
       join commerce.exams e on e.id = a.exam_id
      ${status ? 'where a.status = $1' : ''}
      order by coalesce(a.submitted_at, a.started_at) desc
      limit 100`,
    status ? [status] : [],
  );

  const statusLabel: Record<string, string> = {
    submitted: 'بانتظار التصحيح',
    graded: 'مصححة',
    in_progress: 'مفتوحة',
  };
  const statusTone: Record<string, string> = {
    submitted: 'bg-amber-400/15 text-amber-600 dark:text-amber-300',
    graded: 'bg-emerald-400/15 text-emerald-700 dark:text-emerald-300',
    in_progress: 'bg-lavender/20 text-[#3A3AA8] dark:text-lavender',
  };

  return (
    <div className="mx-auto max-w-[1100px]">
      <AdminHeading title="المحاولات" subtitle="كل محاولات الطلاب على كل الاختبارات، مع حالة التصحيح." />
      <a
        href="/api/admin/export?what=grades"
        className="mt-3 inline-flex h-8 items-center rounded-full border border-tint/20 px-3.5 text-[11.5px] text-ivory/70 transition-colors hover:border-lavender/40 hover:text-ivory"
      >
        تصدير الدرجات Excel
      </a>

      <div className="mt-4 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/admin/attempts?filter=${t.key}`}
            className={`num rounded-full px-3.5 py-1.5 text-[11.5px] transition-colors ${
              active === t.key
                ? 'bg-gradient-to-l from-plum to-[#244BFF] font-bold text-white'
                : 'border border-tint/15 text-ivory/60 hover:text-ivory'
            }`}
          >
            {t.label} · {countFor(t.key)}
          </Link>
        ))}
      </div>

      {rows.length === 0 ? (
        <p className="mt-6 glass-soft rounded-[22px] px-5 py-8 text-[12.5px] text-ivory/55">مفيش محاولات في الحالة دي.</p>
      ) : (
        <ul className="mt-4 space-y-2.5">
          {rows.map((a) => (
            <li key={a.id}>
              <Link
                href={`/admin/attempts/${a.id}`}
                className="glass flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[22px] px-4 py-3.5 transition-colors hover:border-lavender/30"
              >
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="text-[13px] font-semibold text-ivory">{a.student}</span>
                    <span className="num text-[10.5px] text-ivory/40" dir="ltr">{a.phone}</span>
                    {a.is_test ? (
                      <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[9.5px] font-bold text-amber-700 dark:text-amber-300">حساب تجريبي</span>
                    ) : null}
                  </span>
                  <span className="mt-1 block truncate text-[11.5px] text-ivory/55">{a.exam}</span>
                  <span className="num mt-1 block text-[10.5px] text-ivory/35">
                    {a.submitted_at ? `اتسلّمت ${formatDateTime(a.submitted_at)}` : 'لسه مفتوحة'} · {a.answers} إجابة
                    {Number(a.ungraded) > 0 ? ` · ${a.ungraded} مستنية تصحيح` : ''}
                  </span>
                </span>
                <span className="flex items-center gap-3">
                  <span className="num text-[13px] font-bold text-ivory" dir="ltr">
                    {a.status === 'in_progress' ? '—' : `${a.score ?? 0} / ${a.max_score ?? 0}`}
                  </span>
                  <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${statusTone[a.status] ?? 'bg-tint/10 text-ivory/60'}`}>
                    {statusLabel[a.status] ?? a.status}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
