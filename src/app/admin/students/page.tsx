import { requirePerm } from '../../../lib/session';
import { q, one } from '../../../lib/db';
import { formatDateTime } from '../../../lib/format';
import Link from 'next/link';
import { createStudentsBulk, deleteStudent, handleResetRequest, resetStudentPassword, toggleStudentActive, updateStudent } from '../../../lib/admin-actions';
import { ACard, AInput, ALabel, APrimary, ATextarea, AdminHeading } from '../../../components/admin-ui';
import { AnimatedDeleteButton } from '../../../components/animated-delete';
import { CopyBatch } from '../../../components/admin/copy-batch';
import { Search } from '../../../components/icons/Search';
import { whatsappHref, whatsappText } from '../../../lib/telegram-deliver';

export const dynamic = 'force-dynamic';

type BatchRow = { name: string; phone: string; password: string | null; status: 'created' | 'exists' | 'bad' };

export default async function AdminStudents({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; q?: string; batch?: string; bulk?: string }>;
}) {
  await requirePerm('students');
  const { tab, q: rawQ, batch, bulk } = await searchParams;
  const showTest = tab === 'test';
  const term = (rawQ ?? '').trim().slice(0, 60);
  const like = term ? `%${term}%` : null;

  const [students, resets, batchRow] = await Promise.all([
    q<{ id: string; full_name: string; phone: string | null; email: string | null; section: string | null; student_code: string | null; is_active: boolean; must_change_password: boolean; last_login_at: string | null; attempts: string }>(
      `select u.id, u.full_name, u.phone, u.email, u.section, u.student_code, u.is_active, u.must_change_password,
              u.last_login_at::text as last_login_at,
              (select count(*) from commerce.attempts a where a.user_id = u.id and a.status <> 'in_progress')::text as attempts
         from commerce.users u
        where u.role = 'student' and u.is_test = ${showTest ? 'true' : 'false'}
          and ($1::text is null or u.full_name ilike $1 or u.phone like $1 or u.email ilike $1 or coalesce(u.student_code,'') ilike $1)
        order by u.created_at desc`,
      [like],
    ),
    q<{ id: string; phone: string; created_at: string }>(
      `select id, phone, created_at::text as created_at from commerce.password_resets where status = 'pending' order by created_at desc`,
    ),
    batch
      ? one<{ rows: BatchRow[]; created_at: string }>(
          `select rows, created_at::text as created_at from commerce.student_batches where id = $1`,
          [batch],
        ).catch(() => null)
      : Promise.resolve(null),
  ]);

  return (
    <div className="mx-auto max-w-[1200px]">
      <AdminHeading title="الطلاب" subtitle="إنشاء الحسابات بكلمة مرور مؤقتة، إعادة تعيينها، تعطيلها أو حذفها." />

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Link href="/admin/students" className={`rounded-full px-3.5 py-1.5 text-[11.5px] ${showTest ? 'border border-tint/15 text-ivory/60' : 'bg-gradient-to-l from-plum to-[#244BFF] font-bold text-white'}`}>الطلاب</Link>
        <Link href="/admin/students?tab=test" className={`rounded-full px-3.5 py-1.5 text-[11.5px] ${showTest ? 'bg-gradient-to-l from-plum to-[#244BFF] font-bold text-white' : 'border border-tint/15 text-ivory/60'}`}>حسابات تجريبية</Link>
        <a
          href="/api/admin/export?what=students"
          className="ms-auto inline-flex h-8 items-center rounded-full border border-tint/20 px-3.5 text-[11.5px] text-ivory/70 transition-colors hover:border-lavender/40 hover:text-ivory"
        >
          تصدير Excel
        </a>
      </div>

      <form method="get" className="mt-4 flex items-center gap-2">
        {showTest ? <input type="hidden" name="tab" value="test" /> : null}
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute end-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ivory/35" strokeWidth={1.8} />
          <input
            name="q"
            defaultValue={term}
            placeholder="ابحث بالاسم أو رقم الهاتف أو الكود"
            aria-label="ابحث في الطلاب"
            className="h-11 w-full rounded-2xl bg-tint/[0.06] pe-11 ps-4 text-[12.5px] text-ivory placeholder:text-ivory/35 focus:bg-tint/[0.09] focus:outline-none"
          />
        </div>
        <button type="submit" className="h-11 shrink-0 rounded-full border border-tint/20 px-4 text-[12px] text-ivory/75 transition-colors hover:border-lavender/40 hover:text-ivory">
          بحث
        </button>
        {term ? (
          <Link href={showTest ? '/admin/students?tab=test' : '/admin/students'} className="h-11 shrink-0 rounded-full px-3 text-[12px] leading-[44px] text-ivory/45 hover:text-ivory">
            مسح
          </Link>
        ) : null}
      </form>
      {term ? (
        <p className="mt-2 text-[11px] text-ivory/40">
          {students.length > 0 ? `${students.length} نتيجة لـ «${term}»` : `مفيش طالب فيه «${term}»`}
        </p>
      ) : null}

      {batchRow ? (
        <ACard className="mt-5" title="الحسابات الجديدة" subtitle="كلمات المرور دي بتظهر مرة واحدة. انسخها وسلّمها للطلاب، وكل واحد هيُطلب منه يغيّرها أول دخول.">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="num text-[11px] text-ivory/45">{formatDateTime(batchRow.created_at)}</p>
            <CopyBatch rows={batchRow.rows} />
          </div>
          <ul className="max-h-[320px] space-y-1 overflow-auto pe-1">
            {batchRow.rows.map((r, i) => (
              <li key={i} className="flex items-center justify-between gap-3 rounded-xl px-2 py-1.5 text-[11.5px] odd:bg-tint/[0.03]">
                <span className="min-w-0 truncate text-ivory/80">{r.name}</span>
                <span className="num shrink-0 text-ivory/45" dir="ltr">{r.phone || '—'}</span>
                <span className="num shrink-0 text-lime-ink" dir="ltr">
                  {r.password ?? (r.status === 'exists' ? 'موجود قبل كده' : 'رقم غير صالح')}
                </span>
              </li>
            ))}
          </ul>
        </ACard>
      ) : null}
      {bulk === 'empty' ? (
        <p className="mt-4 rounded-2xl border border-amber-400/25 bg-amber-400/10 px-4 py-3 text-[12px] text-amber-200">
          مفيش سطور في القائمة. اكتب اسم ورقم في كل سطر.
        </p>
      ) : null}

      {resets.length > 0 ? (
        <ACard className="mt-5" title="طلبات استعادة كلمة مرور" subtitle="الطالب طلب من شاشة الدخول. اعمل له كلمة مؤقتة من القائمة تحت.">
          <ul className="space-y-1">
            {resets.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-2">
                <span className="num text-[12px] text-ivory/70">{r.phone} <span className="text-ivory/35">· {formatDateTime(r.created_at)}</span></span>
                <form action={handleResetRequest}>
                  <input type="hidden" name="id" value={r.id} />
                  <button type="submit" className="text-[11.5px] text-lime-ink hover:underline">تم التعامل</button>
                </form>
              </li>
            ))}
          </ul>
        </ACard>
      ) : null}

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div>
          {students.length === 0 ? (
            <p className="glass-soft rounded-[22px] px-5 py-8 text-[12.5px] text-ivory/55">
              {term ? 'مفيش طالب مطابق للبحث.' : 'لا يوجد طلاب مسجّلون بعد.'}
            </p>
          ) : (
            <ul className="space-y-3">
              {students.map((s) => (
                <li key={s.id} className="glass rounded-[24px] px-4 py-4 sm:px-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 text-[13px] text-ivory">
                        <Link href={`/admin/students/${s.id}`} className="truncate hover:text-lime-ink">{s.full_name}</Link>
                        {!s.is_active ? <span className="rounded border border-red-400/40 px-1.5 text-[10px] text-red-300">معطّل</span> : null}
                        {s.must_change_password ? <span className="rounded border border-lime/40 px-1.5 text-[10px] text-lime-ink">كلمة مؤقتة</span> : null}
                      </p>
                      <p className="num mt-0.5 flex flex-wrap items-center gap-x-2 text-[10.5px] text-ivory/40">
                        <span>
                          {s.phone ?? s.email ?? 'بدون رقم'}{s.student_code ? ` · ${s.student_code}` : ''} · {s.attempts} محاولة
                          {s.last_login_at ? ` · آخر دخول ${formatDateTime(s.last_login_at)}` : ' · لم يدخل بعد'}
                        </span>
                        {/* ready to forward, for a student who has not opened the bot yet */}
                        {s.phone ? (
                          <a
                            href={whatsappHref(s.phone, whatsappText(s.full_name, s.phone, null))}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-full border border-emerald/25 px-2 py-0.5 text-[10px] text-emerald-soft transition-colors hover:border-emerald/60"
                          >
                            واتساب
                          </a>
                        ) : null}
                      </p>
                    </div>
                    <form action={toggleStudentActive}>
                      <input type="hidden" name="id" value={s.id} />
                      <button type="submit" className="h-8 rounded-full border border-tint/20 px-3 text-[11.5px] text-ivory/70 transition-colors hover:border-lavender/40 hover:text-ivory">
                        {s.is_active ? 'تعطيل' : 'تفعيل'}
                      </button>
                    </form>
                    <div data-delete-scope className="flex flex-wrap items-center gap-2">
                      <input type="hidden" name="id" value={s.id} />
                      <input
                        name="confirm"
                        placeholder="اكتب «حذف» للتأكيد"
                        aria-label="تأكيد الحذف بكتابة كلمة حذف"
                        className="h-8 w-[150px] rounded-full border border-red-400/25 bg-transparent px-3 text-[10.5px] text-ivory/70 placeholder:text-ivory/25 focus:border-red-400/60 focus:outline-none"
                      />
                      <AnimatedDeleteButton
                        action={deleteStudent}
                        payload={{ id: s.id }}
                        requireInput={{ name: 'confirm', expected: 'حذف' }}
                        label="حذف الطالب"
                      />
                    </div>
                  </div>

                  <div className="mt-4 grid gap-3 lg:grid-cols-[1.5fr_1fr]">
                    <form action={updateStudent} className="glass-soft rounded-[20px] p-3.5">
                      <input type="hidden" name="id" value={s.id} />
                      <p className="mb-2 text-[11px] text-ivory/50">تعديل البيانات</p>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1.5fr_0.8fr_auto] sm:items-center">
                        <AInput name="fullName" defaultValue={s.full_name} maxLength={120} placeholder="الاسم الكامل" aria-label="الاسم الكامل" />
                        <AInput name="studentCode" defaultValue={s.student_code ?? ''} maxLength={40} placeholder="كود الطالب" aria-label="كود الطالب" />
                        <APrimary className="justify-center">حفظ</APrimary>
                      </div>
                      <p className="mt-2 text-[10.5px] leading-5 text-ivory/40">
                        اكتب الاسم بالحروف العربية، لأنه يظهر داخل جمل عربية في الصفحة الرئيسية.
                      </p>
                    </form>

                    <form action={resetStudentPassword} className="glass-soft rounded-[20px] p-3.5">
                      <input type="hidden" name="id" value={s.id} />
                      <p className="mb-2 text-[11px] text-ivory/50">كلمة مرور مؤقتة <span className="text-ivory/30">· ٨ أحرف ورقم</span></p>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto] sm:items-center">
                        <AInput name="tempPassword" required minLength={8} dir="ltr" aria-label="كلمة مرور مؤقتة" />
                        <APrimary className="justify-center">إعادة تعيين</APrimary>
                      </div>
                    </form>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="space-y-6">
          <ACard title="إضافة قائمة طلاب" subtitle="انسخ الأسماء والأرقام من الورق أو من واتساب والصقها هنا، سطر لكل طالب.">
            <form action={createStudentsBulk} className="space-y-3">
              <div>
                <ALabel hint="اسم + 01xxxxxxxxx">القائمة</ALabel>
                <ATextarea
                  name="list"
                  rows={7}
                  required
                  dir="rtl"
                  placeholder={'محمد أحمد 01012345678\nسارة علي، 01123456789'}
                  className="text-[12px] leading-7"
                />
              </div>
              <p className="text-[10.5px] leading-5 text-ivory/40">
                الترتيب مش مهم: البرنامج بيلقط رقم الموبايل ويعرف الاسم لوحده. الأرقام الموجودة قبل كده بتتخطى.
              </p>
              <APrimary className="w-full">إنشاء الحسابات</APrimary>
            </form>
          </ACard>
        </div>
      </div>
    </div>
  );
}
