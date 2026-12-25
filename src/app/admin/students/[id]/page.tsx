import Link from 'next/link';
import { notFound } from 'next/navigation';
import { one, q } from '../../../../lib/db';
import { formatDateTime, formatBytes, percent } from '../../../../lib/format';
import { resetStudentPassword, toggleStudentActive, deleteStudent } from '../../../../lib/admin-actions';
import { ACard, AInput, ALabel, APrimary, AdminHeading } from '../../../../components/admin-ui';
import { AnimatedDeleteButton } from '../../../../components/animated-delete';
import { ArrowLeft } from '../../../../components/icons/ArrowLeft';

export const dynamic = 'force-dynamic';

export default async function StudentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const [student, views, attempts, lessons] = await Promise.all([
    one<{
      id: string;
      full_name: string;
      phone: string;
      student_code: string | null;
      section: string | null;
      is_active: boolean;
      must_change_password: boolean;
      created_at: string;
      last_login_at: string | null;
      has_avatar: boolean;
      avatar_key: string | null;
    }>(
      `select id, full_name, phone, student_code, section, is_active, must_change_password,
              created_at::text as created_at, last_login_at::text as last_login_at,
              (avatar_data is not null) as has_avatar, avatar_key
         from commerce.users where id = $1 and role = 'student'`,
      [id],
    ),
    q<{ title: string; subject_name: string; last_page: number | null; page_count: number | null; updated_at: string; byte_size: number }>(
      `select m.title, s.name_ar as subject_name, mv.last_page, m.page_count, mv.updated_at::text as updated_at, m.byte_size
         from commerce.material_views mv
         join commerce.materials m on m.id = mv.material_id
         join commerce.subjects s on s.id = m.subject_id
        where mv.user_id = $1
        order by mv.updated_at desc
        limit 12`,
      [id],
    ),
    q<{ id: string; title: string; subject_name: string; score: string | null; max_score: string | null; status: string; at: string }>(
      `select a.id, e.title, s.name_ar as subject_name, a.score::text as score, a.max_score::text as max_score, a.status,
              coalesce(a.submitted_at, a.started_at)::text as at
         from commerce.attempts a
         join commerce.exams e on e.id = a.exam_id
         join commerce.subjects s on s.id = e.subject_id
        where a.user_id = $1
        order by coalesce(a.submitted_at, a.started_at) desc
        limit 12`,
      [id],
    ),
    one<{ done: string; total: string }>(
      `select count(*) filter (where lp.completed_at is not null)::text as done, count(*)::text as total
         from commerce.lesson_progress lp where lp.user_id = $1`,
      [id],
    ).catch(() => null),
  ]);

  if (!student) notFound();

  const graded = attempts.filter((a) => a.status === 'graded' && Number(a.max_score ?? 0) > 0);
  const avg = graded.length
    ? Math.round(graded.reduce((sum, a) => sum + percent(Number(a.score ?? 0), Number(a.max_score ?? 0)), 0) / graded.length)
    : 0;
  const initials = student.full_name.trim().charAt(0) || 'ط';

  const stat = (label: string, value: string, hint?: string) => (
    <div className="glass-soft rounded-[22px] px-4 py-3.5">
      <p className="text-[10.5px] text-ivory/45">{label}</p>
      <p className="num mt-1 font-display text-[20px] font-black text-ivory">{value}</p>
      {hint ? <p className="mt-0.5 text-[10px] text-ivory/35">{hint}</p> : null}
    </div>
  );

  return (
    <div className="mx-auto max-w-[1000px]">
      <Link href="/admin/students" className="mb-3 inline-flex items-center gap-1.5 text-[11.5px] text-ivory/50 hover:text-ivory">
        <ArrowLeft className="h-3.5 w-3.5 rotate-180" strokeWidth={1.8} /> كل الطلاب
      </Link>
      <AdminHeading title={student.full_name} subtitle={`${student.phone}${student.student_code ? ` · ${student.student_code}` : ''}`} />

      <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          <div className="glass gloss rounded-[26px] p-4 sm:p-5">
            <div className="flex items-center gap-3.5">
              <span className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-tint/[0.08]">
                {student.has_avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/api/profile/${student.id}/avatar`} alt="" className="h-full w-full object-cover" loading="lazy" decoding="async" />
                ) : (
                  <span className="font-display text-[20px] font-black text-ivory/70">{initials}</span>
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 text-[13.5px] text-ivory">
                  {student.full_name}
                  {!student.is_active ? <span className="rounded border border-red-400/40 px-1.5 text-[10px] text-red-300">معطّل</span> : null}
                  {student.must_change_password ? <span className="rounded border border-lime/40 px-1.5 text-[10px] text-lime-ink">كلمة مؤقتة</span> : null}
                </p>
                <p className="num mt-1 text-[10.5px] text-ivory/40">
                  عضو من {formatDateTime(student.created_at)}
                  {student.last_login_at ? ` · آخر دخول ${formatDateTime(student.last_login_at)}` : ' · لم يدخل بعد'}
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {stat('محاولات', String(attempts.length))}
              {stat('متوسط الدرجات', graded.length ? `${avg}%` : '—', graded.length ? `${graded.length} اختبار مصحّح` : 'لسه مفيش')}
              {stat('ملفات فتحها', String(views.length))}
              {stat('دروس', lessons ? `${lessons.done} / ${lessons.total}` : '—', 'اللي خلّصها')}
            </div>
          </div>

          <ACard title="آخر الملفات اللي فتحها" subtitle="آخر صفحة وصل لها في كل ملخص.">
            {views.length === 0 ? (
              <p className="py-3 text-[12px] text-ivory/40">لسه مفتحش أي ملف.</p>
            ) : (
              <ul className="space-y-1">
                {views.map((v, i) => (
                  <li key={i} className="flex items-center justify-between gap-3 rounded-xl px-1 py-2 odd:bg-tint/[0.03]">
                    <div className="min-w-0">
                      <p className="truncate text-[12.5px] text-ivory/85">{v.title}</p>
                      <p className="num mt-0.5 text-[10px] text-ivory/35">
                        {v.subject_name} · {formatBytes(v.byte_size)}
                        {v.page_count ? ` · ${v.page_count} صفحة` : ''}
                      </p>
                    </div>
                    <div className="shrink-0 text-end">
                      <p className="num text-[11px] text-lime-ink">{v.last_page ? `صفحة ${v.last_page}` : 'فتحه'}</p>
                      <p className="num text-[10px] text-ivory/30">{formatDateTime(v.updated_at)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </ACard>

          <ACard title="نتايج الاختبارات" subtitle="آخر ١٢ محاولة.">
            {attempts.length === 0 ? (
              <p className="py-3 text-[12px] text-ivory/40">لسه مدخلش أي اختبار.</p>
            ) : (
              <ul className="space-y-1">
                {attempts.map((a) => (
                  <li key={a.id} className="flex items-center justify-between gap-3 rounded-xl px-1 py-2 odd:bg-tint/[0.03]">
                    <div className="min-w-0">
                      <p className="truncate text-[12.5px] text-ivory/85">{a.title}</p>
                      <p className="num mt-0.5 text-[10px] text-ivory/35">
                        {a.subject_name} · {formatDateTime(a.at)}
                      </p>
                    </div>
                    <div className="shrink-0 text-end">
                      <p className="num text-[11px] text-ivory/80">
                        {a.status === 'in_progress' ? 'لم يكتمل' : `${Number(a.score ?? 0)} / ${Number(a.max_score ?? 0)}`}
                      </p>
                      <p className="text-[10px] text-ivory/35">
                        {a.status === 'graded' ? 'مصحّح' : a.status === 'submitted' ? 'بانتظار التصحيح' : ''}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </ACard>
        </div>

        <div className="space-y-4">
          <ACard title="إجراءات">
            <form action={resetStudentPassword} className="space-y-2">
              <input type="hidden" name="id" value={student.id} />
              <ALabel hint="8 أحرف + رقم">كلمة مرور مؤقتة</ALabel>
              <AInput name="tempPassword" required minLength={8} dir="ltr" aria-label="كلمة مرور مؤقتة" />
              <APrimary className="w-full justify-center">إعادة تعيين</APrimary>
            </form>
            <form action={toggleStudentActive} className="mt-3">
              <input type="hidden" name="id" value={student.id} />
              <button type="submit" className="h-10 w-full rounded-full border border-tint/20 text-[11.5px] text-ivory/70 transition-colors hover:border-lavender/40 hover:text-ivory">
                {student.is_active ? 'تعطيل الحساب' : 'تفعيل الحساب'}
              </button>
            </form>
            <div className="mt-3 space-y-2">
              <input
                name="confirm"
                placeholder={`اكتب «${student.full_name}» للحذف`}
                aria-label="تأكيد الحذف بكتابة اسم الطالب"
                className="h-9 w-full rounded-full border border-red-400/25 bg-transparent px-3 text-[10.5px] text-ivory/70 placeholder:text-ivory/25 focus:border-red-400/60 focus:outline-none"
              />
              <AnimatedDeleteButton
                action={deleteStudent}
                payload={{ id: student.id }}
                requireInput={{ name: 'confirm', expected: student.full_name }}
                label="حذف الطالب"
              />
            </div>
          </ACard>

          <ACard title="بياناته">
            <ul className="space-y-2 text-[11.5px]">
              {[
                ['رقم الهاتف', student.phone],
                ['كود الطالب', student.student_code ?? '—'],
                ['السكشن', student.section ?? '—'],
                ['الحالة', student.is_active ? 'نشط' : 'معطّل'],
                ['كلمة المرور', student.must_change_password ? 'مؤقتة، لازم يغيّرها' : 'غيّرها بنفسه'],
              ].map(([k, v]) => (
                <li key={k} className="flex items-center justify-between gap-3">
                  <span className="text-ivory/40">{k}</span>
                  <span className="num text-ivory/80">{v}</span>
                </li>
              ))}
            </ul>
          </ACard>
        </div>
      </div>
    </div>
  );
}
