import Link from 'next/link';
import { one, q } from '../../lib/db';
import { formatDateTime } from '../../lib/format';
import { requireAdmin } from '../../lib/session';
import { actionKind, actionLabel as labelOf, KIND_META } from '../../lib/audit-labels';
import { getAdminPulse } from '../../lib/admin-pulse';
import { PulseSurface } from '../../components/admin/pulse-surface';

export const dynamic = 'force-dynamic';

/** كارت لكل قسم في لوحة الأدمن — القسم كله من مكان واحد بدل ما تدوّر عليه. */
function HubCard({
  title,
  desc,
  value,
  href,
  action,
  tone = 'default',
}: {
  title: string;
  desc: string;
  value?: string | number;
  href: string;
  action?: string;
  tone?: 'default' | 'alert';
}) {
  return (
    <div className="glass flex flex-col rounded-[24px] p-4 transition-colors hover:border-lavender/30">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[14px] font-bold text-ivory">{title}</p>
          <p className="mt-1 text-[11px] leading-5 text-ivory/45">{desc}</p>
        </div>
        {typeof value !== 'undefined' ? (
          <span className={`num shrink-0 text-[22px] leading-none ${tone === 'alert' && Number(value) > 0 ? 'text-amber-500' : 'text-lime-ink'}`}>
            {value}
          </span>
        ) : null}
      </div>
      <div className="mt-4 flex items-center gap-2">
        <Link
          href={href}
          className="inline-flex h-11 flex-1 items-center justify-center rounded-full bg-tint/[0.08] px-4 text-[12.5px] font-bold text-ivory transition-colors hover:bg-tint/[0.14]"
        >
          افتح
        </Link>
        {action ? (
          <Link
            href={href}
            className="inline-flex h-11 items-center justify-center rounded-full border border-ivory/15 px-4 text-[12px] text-ivory/60 transition-colors hover:border-lavender/45 hover:text-ivory"
          >
            {action}
          </Link>
        ) : null}
      </div>
    </div>
  );
}

export default async function AdminOverview() {
  const me = await requireAdmin();
  const limited = me.admin_scope !== 'owner';

  const [counts, recent, pendingResets, ungraded, myPending, myRecent] = await Promise.all([
    one<Record<string, string>>(`select
      (select count(*) from commerce.users where role='student' and is_test = false)::text as students,
      (select count(*) from commerce.subjects)::text as subjects,
      (select count(*) from commerce.exams)::text as exams,
      (select count(*) from commerce.questions)::text as questions`),
    q<{ action: string; created_at: string; actor: string | null }>(
      `select a.action, a.created_at::text as created_at, u.full_name as actor
         from commerce.audit_log a left join commerce.users u on u.id = a.actor_id
        order by a.created_at desc limit 6`,
    ),
    q<{ id: string; phone: string; created_at: string }>(
      `select id, phone, created_at::text as created_at from commerce.password_resets where status = 'pending' order by created_at desc limit 5`,
    ),
    one<{ n: string }>(`select count(*)::text as n from commerce.attempts a join commerce.users u on u.id=a.user_id where a.status = 'submitted' and u.is_test = false`),
    // شغل الأدمن المحدود: المحاولات اللي بانتظار تصحيح في الاختبارات اللي هو بيديرها
    one<{ n: string }>(
      `select count(*)::text as n from commerce.attempts a
         join commerce.users u on u.id = a.user_id
        where a.status = 'submitted' and u.is_test = false and a.graded_by is null`,
    ),
    q<{ action: string; created_at: string; entity: string | null }>(
      `select action, created_at::text as created_at, entity from commerce.audit_log where actor_id = $1 order by created_at desc limit 5`,
      [me.id],
    ),
  ]);

  const pulse = await getAdminPulse();

  const c = counts ?? {};
  const pending = Number(ungraded?.n ?? 0);

  return (
    <div className="mx-auto max-w-[1100px]">
      <header className="pb-5">
        <p className="text-[10px] tracking-[0.2em] text-lime-ink/80">لوحة الأدمن</p>
        <h1 className="mt-3 font-display text-[clamp(1.9rem,7vw,2.5rem)] font-black leading-[1.14] tracking-[-0.02em] text-ivory">
          {limited ? `أهلًا ${me.full_name.split(' ')[0]}` : 'نظرة عامة'}
        </h1>
        <p className="mt-2 text-[12.5px] leading-7 text-ivory/60">كل الأرقام من قاعدة البيانات مباشرة، من غير أي بيانات تجريبية.</p>
      </header>

      <PulseSurface pulse={pulse} />

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {!limited ? (
          <HubCard title="الطلاب" desc="إضافة طالب، تعديل بياناته، إيقاف الحساب" value={Number(c.students ?? 0)} href="/admin/students" action="ضيف طالب" />
        ) : null}
        <HubCard title="المواد والمناهج" desc="مادة جديدة، محاضرات وملخصات PDF" value={Number(c.subjects ?? 0)} href="/admin/subjects" action="ضيف مادة" />
        <HubCard title="الاختبارات" desc="إنشاء، نشر، إخفاء، وحذف بتراجع" value={Number(c.exams ?? 0)} href="/admin/exams" action="اختبار جديد" />
        <HubCard title="التصحيح" desc="مقالي مستني درجة + اقتراح بالذكاء الاصطناعي" value={pending} href="/admin/grading" tone="alert" />
        <HubCard title="المحاولات" desc="كل محاولة ونتيجتها وإجاباتها" href="/admin/attempts" />
        {!limited ? <HubCard title="الإعلانات" desc="رسالة لكل الطلاب أو لمادة" href="/admin/announcements" /> : null}
        {!limited ? <HubCard title="التقارير" desc="أرقام الطلاب والدرجات والمشاركة" href="/admin/reports" /> : null}
        {!limited ? <HubCard title="الأدمنز والصلاحيات" desc="أدمن أعلى، وأدمن أصغر بصلاحيات محددة" href="/admin/admins" action="ضيف أدمن" /> : null}
        {!limited ? <HubCard title="الإعدادات" desc="إعدادات المنصة والتيرم الحالي" href="/admin/settings" /> : null}
      </section>

      <section className="mt-8 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <h2 className="text-[12px] tracking-[0.18em] text-ivory/45">آخر الإجراءات</h2>
          <ul className="mt-3 space-y-1">
            {recent.length === 0 ? (
              <li className="py-3 text-[12.5px] text-ivory/45">لا توجد إجراءات بعد.</li>
            ) : (
              recent.map((r, i) => {
                const meta = KIND_META[actionKind(r.action)];
                return (
                  <li key={i}>
                    <Link
                      href={`/admin/audit?q=${encodeURIComponent(r.action)}`}
                      className="flex items-center justify-between gap-3 rounded-2xl px-2 py-2 transition-colors hover:bg-tint/[0.04]"
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border ${meta.tone}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-[12px] text-ivory/80">{labelOf(r.action)}</span>
                          {r.actor ? <span className="block truncate text-[10px] text-ivory/35">{r.actor}</span> : null}
                        </span>
                      </span>
                      <span className="num shrink-0 text-[10px] text-ivory/35">{formatDateTime(r.created_at)}</span>
                    </Link>
                  </li>
                );
              })
            )}
          </ul>
          <Link href="/admin/audit" className="mt-3 inline-block text-[11.5px] text-lime-ink hover:underline">
            السجل الكامل
          </Link>
        </div>

        <div className="min-w-0 space-y-4">
          <div className="glass rounded-[24px] p-4">
            <h2 className="text-[12px] tracking-[0.18em] text-ivory/45">محتاج إجراء</h2>
            <ul className="mt-3 space-y-2 text-[12.5px]">
              <li className="flex items-center justify-between">
                <Link href="/admin/attempts" className="text-ivory/75 hover:text-ivory">محاولات بانتظار التصحيح</Link>
                <span className="num text-lime-ink">{pending}</span>
              </li>
              <li className="flex items-center justify-between">
                <Link href="/admin/students" className="text-ivory/75 hover:text-ivory">طلبات استعادة كلمة مرور</Link>
                <span className="num text-lime-ink">{pendingResets.length}</span>
              </li>
            </ul>
            {pendingResets.length > 0 ? (
              <ul className="mt-3 space-y-1.5 pt-2">
                {pendingResets.map((r) => (
                  <li key={r.id} className="num flex items-center justify-between text-[11.5px] text-ivory/60">
                    <span>{r.phone}</span>
                    <span className="text-ivory/35">{formatDateTime(r.created_at)}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          {limited ? (
            <div className="glass rounded-[24px] p-4">
              <h2 className="text-[12px] tracking-[0.18em] text-ivory/45">مهامي</h2>
              <p className="mt-2 text-[11.5px] text-ivory/50">
                <span className="num text-lime-ink">{Number(myPending?.n ?? 0)}</span> محاولة بانتظار التصحيح —{' '}
                <Link href="/admin/attempts" className="text-lime-ink hover:underline">افتحها</Link>
              </p>
              <ul className="mt-2 space-y-1">
                {myRecent.length === 0 ? (
                  <li className="text-[11.5px] text-ivory/40">مفيش إجراءات لسه.</li>
                ) : (
                  myRecent.map((r, i) => (
                    <li key={i} className="flex items-center justify-between text-[11px] text-ivory/60">
                      <span className="truncate">{labelOf(r.action)}</span>
                      <span className="num shrink-0 text-ivory/30">{formatDateTime(r.created_at)}</span>
                    </li>
                  ))
                )}
              </ul>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
