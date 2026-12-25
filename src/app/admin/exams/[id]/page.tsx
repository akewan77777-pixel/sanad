import { getSessionUser } from '../../../../lib/session';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from '../../../../components/icons/ArrowLeft';
import { one, q } from '../../../../lib/db';
import { formatDateTime } from '../../../../lib/format';
import { clearExamQuestions, deleteExam, deleteQuestion, gradeAnswer, gradeAttempt, updateExam } from '../../../../lib/admin-actions';
import { ACard, AInput, ALabel, APrimary, ASelect, ATextarea, AdminHeading } from '../../../../components/admin-ui';
import { AnimatedDeleteButton } from '../../../../components/animated-delete';
import { ImportQuestions } from '../../../../components/admin/import-questions';
import { ClearQuestionsButton } from '../../../../components/admin/clear-questions';
import { questionsPerAttempt } from '../../../../lib/exam-sampling';

export const dynamic = 'force-dynamic';

const toLocal = (value: string | null) => (value ? new Date(value).toISOString().slice(0, 16) : '');

export default async function AdminExamPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ err?: string; clear?: string; page?: string; qs?: string }> }) {
  const me = await getSessionUser();
  const canDelete = me?.admin_scope === 'owner';
  const { id } = await params;
  const { err, clear, page: pageRaw, qs: qsRaw } = await searchParams;
  const PAGE_SIZE = 25;
  const page = Math.max(1, Number(pageRaw ?? 1) || 1);
  const qs = (qsRaw ?? '').trim();
  const exam = await one<{
    id: string; subject_id: string; subject_name: string; title: string; description: string | null; kind: string;
    duration_minutes: number | null; pass_percent: number; attempts_allowed: number | null;
    publish_at: string | null; answers_visible_at: string | null; is_published: boolean;
  }>(
    `select e.id, e.subject_id, s.name_ar as subject_name, e.title, e.description, e.kind, e.duration_minutes, e.pass_percent,
            e.attempts_allowed, e.publish_at::text as publish_at, e.answers_visible_at::text as answers_visible_at, e.is_published
       from commerce.exams e join commerce.subjects s on s.id = e.subject_id where e.id = $1`,
    [id],
  );
  if (!exam) notFound();

  // «عدد الأسئلة لكل محاولة» lives in commerce.settings, not on the exams row
  const perAttempt = await questionsPerAttempt(id);
  // the delete card must say what goes with the exam before anyone presses it
  const attemptCount = Number(
    (await one<{ n: string }>(`select count(*)::text as n from commerce.attempts where exam_id = $1`, [id]))?.n ?? 0,
  );

  // One page of questions at a time: an exam with 800+ questions used to ship
  // every option and answer key in the HTML, which made this screen megabytes.
  const [totalRow, questions, pending] = await Promise.all([
    one<{ n: string }>(
      `select count(*)::text as n from commerce.questions
        where exam_id = $1 and ($2 = '' or prompt ilike '%' || $2 || '%')`,
      [id, qs],
    ),
    q<{ id: string; kind: string; prompt: string; points: string; explanation: string | null; model_answer: string | null; options: { id: string; label: string; is_correct: boolean }[] | null }>(
      `select q.id, q.kind, q.prompt, q.points::text as points, q.explanation, q.model_answer,
              (select json_agg(json_build_object('id', o.id, 'label', o.label, 'is_correct', o.is_correct) order by o.sort_order)
                 from commerce.question_options o where o.question_id = q.id) as options
         from commerce.questions q
        where q.exam_id = $1 and ($2 = '' or q.prompt ilike '%' || $2 || '%')
        order by q.sort_order asc, q.created_at asc
        limit $3 offset $4`,
      [id, qs, PAGE_SIZE, (page - 1) * PAGE_SIZE],
    ),
    q<{
      attempt_id: string; student: string; phone: string; submitted_at: string; essay_id: string;
      essay_prompt: string; essay_text: string | null; points: string; answer_id: string | null;
      awarded: string | null; grader_note: string | null; graded_at: string | null; grader: string | null;
    }>(
      `select a.id as attempt_id, u.full_name as student, u.phone, a.submitted_at::text as submitted_at,
              q.id as essay_id, q.prompt as essay_prompt, ans.essay_text, q.points::text as points,
              ans.id as answer_id, ans.points_awarded::text as awarded, ans.grader_note,
              ans.graded_at::text as graded_at, gu.full_name as grader
         from commerce.attempts a
         join commerce.users u on u.id = a.user_id
         join commerce.questions q on q.exam_id = a.exam_id and q.kind = 'essay'
         left join commerce.answers ans on ans.attempt_id = a.id and ans.question_id = q.id
         left join commerce.users gu on gu.id = ans.graded_by
        where a.exam_id = $1 and a.status = 'submitted'
        order by a.submitted_at desc`,
      [id],
    ),
  ]);

  const total = Number(totalRow?.n ?? 0);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const pageClamped = Math.min(page, pages);
  const offset = (pageClamped - 1) * PAGE_SIZE;

  return (
    <div className="mx-auto max-w-[1200px]">
      <Link href={`/admin/subjects/${exam.subject_id}`} className="inline-flex items-center gap-1.5 text-[11.5px] text-ivory/45 hover:text-ivory">
        <ArrowLeft className="h-3.5 w-3.5 rotate-180" strokeWidth={1.8} /> {exam.subject_name}
      </Link>
      <div className="mt-4">
        <AdminHeading title={exam.title} subtitle={`${total} سؤال · ${exam.is_published ? 'منشور' : 'مخفي'}`} />

        {canDelete && total > 0 ? (
          <div className="mb-4 mt-3">
            <ClearQuestionsButton examId={exam.id} title={exam.title} total={total} />
          </div>
        ) : null}

        {clear === 'nomatch' ? (
          <p className="glass mb-4 rounded-2xl border border-amber-400/30 px-4 py-2.5 text-[12px] text-amber-200">
            الاسم اللي كتبته مش مطابق لاسم الاختبار — مفيش أي سؤال اتمسح.
          </p>
        ) : null}
        {clear === 'done' ? (
          <p className="glass mb-4 rounded-2xl border border-emerald/30 px-4 py-2.5 text-[12px] text-emerald-soft">
            اتشالت كل أسئلة الاختبار.
          </p>
        ) : null}

        {total === 0 ? (
          <section className="glass mb-4 rounded-[26px] border border-amber-400/25 p-4 sm:p-5">
            <h2 className="text-[14px] font-bold text-ivory">الاختبار ده لسه مفيهوش أسئلة</h2>
            <p className="mt-1 text-[11.5px] leading-6 text-ivory/50">
              الطالب مش هيشوف الاختبار قبل ما تحط فيه أسئلة. ارفع ملف الأسئلة من الكارت اللي تحت.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <a href="#import" className="btn-primary inline-flex h-10 items-center rounded-full px-4 text-[12px] font-bold text-ivory">
                ارفع ملف أسئلة
              </a>
            </div>
          </section>
        ) : null}
      {err ? (
        <p className="mt-4 rounded-2xl bg-red-500/12 px-4 py-3 text-[12.5px] leading-7 text-red-800 dark:bg-red-500/15 dark:text-red-200">
          {err === 'noquestions'
            ? 'مينفعش ينشر اختبار من غير أسئلة. ارفع ملف أسئلة الأول، والاختبار سايبه مقفول.'
            : err === 'pointsoutofrange'
              ? 'الدرجة لازم تكون بين صفر والدرجة النهائية للسؤال. الدرجة اللي كتبتها أكبر أو أصغر من المسموح، فمفيش حاجة اتسجلت.'
              : err === 'ungradedanswers'
                ? 'فيه أسئلة لسه من غير درجة. سجّل درجة كل سؤال الأول، وبعدها اقفل المحاولة.'
                : err === 'regradeneeded'
                  ? 'المحاولة دي متصححة ومعتمدة خلاص. لو لازم تغيّر الدرجة، علّم على «تأكيد إعادة التصحيح» وأعد الحفظ — التغيير بيتسجل في سجل النشاط بالدرجة القديمة والجديدة.'
                  : err === 'attemptnotsubmitted'
                    ? 'المحاولة دي لسه شغالة (الطالب ماسلّمهاش)، مينفعش تتصحح.'
                    : 'فيه بيانات ناقصة: العنوان مطلوب، والمدة لازم تكون أكبر من صفر، ونسبة النجاح بين 1 و100.'}
        </p>
      ) : null}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          <ACard title="الأسئلة" subtitle={total > PAGE_SIZE ? `${total} سؤال · صفحة ${pageClamped} من ${pages}` : undefined}>
            <form method="get" className="mb-4 flex gap-2">
              <input
                name="qs"
                defaultValue={qs}
                placeholder="دوّر في الأسئلة"
                className="h-10 min-w-0 flex-1 rounded-full bg-tint/[0.06] px-4 text-[12px] text-ivory placeholder:text-ivory/35 focus:outline-none focus:ring-1 focus:ring-lavender/50"
              />
              <button type="submit" className="inline-flex h-10 shrink-0 items-center rounded-full bg-tint/[0.10] px-4 text-[12px] font-bold text-ivory/85">
                دوّر
              </button>
              {qs ? (
                <Link href={`/admin/exams/${exam.id}`} className="inline-flex h-10 shrink-0 items-center rounded-full px-3 text-[11.5px] text-ivory/45">
                  مسح
                </Link>
              ) : null}
            </form>
            <ol className="cv-auto space-y-4">
              {questions.map((qq, i) => (
                <li key={qq.id} className="rounded-2xl bg-tint/[0.04] p-3">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-[12.5px] leading-7 text-ivory/85">
                      <span className="num text-ivory/40">{offset + i + 1}.</span> {qq.prompt}
                    </p>
                    {canDelete ? (
  <AnimatedDeleteButton
                        action={deleteQuestion}
                        payload={{ id: qq.id, examId: exam.id }}
                        label="حذف السؤال"
                      />
) : null}
                  </div>
                  {qq.options ? (
                    <ul className="mt-2 space-y-1">
                      {qq.options.map((o) => (
                        <li key={o.id} className={`num text-[11.5px] ${o.is_correct ? 'text-emerald-300' : 'text-ivory/50'}`}>
                          {o.label === 'true' ? 'صح' : o.label === 'false' ? 'خطأ' : o.label}
                          {o.is_correct ? ' ✓' : ''}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {qq.model_answer ? <p className="mt-2 rounded bg-emerald-500/5 p-2 text-[11.5px] leading-6 text-ivory/60">نموذج الإجابة: {qq.model_answer}</p> : null}
                  {qq.explanation ? <p className="mt-1 text-[11px] text-ivory/40">تفسير: {qq.explanation}</p> : null}
                  <p className="num mt-1 text-[10.5px] text-lime-ink/70">{qq.points} درجة</p>
                </li>
              ))}
              {total === 0 ? <li className="text-[12px] text-ivory/40">لا توجد أسئلة بعد.</li> : null}
              {total > 0 && questions.length === 0 ? <li className="text-[12px] text-ivory/40">مفيش سؤال فيه «{qs}».</li> : null}
            </ol>
            {pages > 1 ? (
              <nav className="mt-5 flex items-center justify-between gap-2" aria-label="صفحات الأسئلة">
                {pageClamped > 1 ? (
                  <Link
                    href={`/admin/exams/${exam.id}?page=${pageClamped - 1}${qs ? `&qs=${encodeURIComponent(qs)}` : ''}`}
                    className="inline-flex h-10 items-center rounded-full bg-tint/[0.08] px-4 text-[12px] text-ivory/85"
                  >
                    السابق
                  </Link>
                ) : <span />}
                <span className="num text-[11.5px] text-ivory/45">{pageClamped} / {pages}</span>
                {pageClamped < pages ? (
                  <Link
                    href={`/admin/exams/${exam.id}?page=${pageClamped + 1}${qs ? `&qs=${encodeURIComponent(qs)}` : ''}`}
                    className="inline-flex h-10 items-center rounded-full bg-tint/[0.08] px-4 text-[12px] text-ivory/85"
                  >
                    التالي
                  </Link>
                ) : <span />}
              </nav>
            ) : null}
          </ACard>

          <div id="import" className="scroll-mt-24">
          <ACard title="استيراد أسئلة من ملف" subtitle="ارفع ملف الأسئلة، والنظام يوزّع كل سؤال على نوعه لوحده، وتشوف المعاينة قبل الحفظ.">
            <ImportQuestions examId={exam.id} />
          </ACard>
          </div>


          <div className="mt-5 flex flex-wrap gap-2">
            <Link
              href={`/admin/exams/${id}/keys`}
              className="rounded-full border border-tint/20 px-4 py-2 text-[11.5px] text-ivory/75 transition-colors hover:border-lavender/40 hover:text-ivory"
            >
              مراجعة مفاتيح الإجابات
            </Link>
            <Link
              href={`/admin/attempts?filter=all`}
              className="rounded-full border border-tint/20 px-4 py-2 text-[11.5px] text-ivory/75 transition-colors hover:border-lavender/40 hover:text-ivory"
            >
              كل المحاولات
            </Link>
          </div>

          <ACard title="تصحيح المقالي" subtitle="المحاولات التي تحتوي أسئلة مقالية تبقى «بانتظار التصحيح» حتى تُسجَّل الدرجة.">
            {pending.length === 0 ? (
              <p className="text-[12px] text-ivory/40">لا توجد محاولات بانتظار التصحيح.</p>
            ) : (
              <ul className="space-y-4">
                {pending.map((row) => (
                  <li key={`${row.attempt_id}-${row.essay_id}`} className="rounded-2xl bg-tint/[0.04] p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[11.5px] text-ivory/55">
                        {row.student} <span className="num text-ivory/35">· {row.phone} · {formatDateTime(row.submitted_at)}</span>
                      </p>
                      <Link href={`/admin/attempts/${row.attempt_id}`} className="text-[11px] text-lavender hover:underline">
                        شاشة التصحيح الكاملة
                      </Link>
                    </div>
                    <p className="mt-2 text-[12px] leading-7 text-ivory/80">{row.essay_prompt}</p>
                    <p className="mt-2 whitespace-pre-wrap rounded bg-tint/[0.03] p-2 text-[11.5px] leading-6 text-ivory/65">{row.essay_text || 'بدون إجابة'}</p>
                    {row.awarded !== null ? (
                      <p className="mt-2 rounded-lg bg-emerald-500/10 px-2.5 py-1.5 text-[10.5px] leading-5 text-emerald-700 dark:text-emerald-300">
                        اتقيّمت{row.grader ? ` بواسطة ${row.grader}` : ''}{row.graded_at ? ` · ${formatDateTime(row.graded_at)}` : ''} — الدرجة {row.awarded} من {row.points}
                        {row.grader_note ? ` · ملاحظة: ${row.grader_note}` : ''}
                      </p>
                    ) : null}
                    <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-end">
                      {row.answer_id ? (
                        <form action={gradeAnswer} className="flex flex-col gap-2 sm:flex-row sm:items-end">
                          <input type="hidden" name="answerId" value={row.answer_id} />
                          <input type="hidden" name="examId" value={exam.id} />
                          <div>
                            <ALabel hint={`من ${row.points}`}>الدرجة</ALabel>
                            <AInput name="points" type="number" step="0.5" min={0} max={Number(row.points)} defaultValue={row.awarded ?? 0} className="w-24" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <ALabel hint="اختياري">ملاحظة على الإجابة</ALabel>
                            <AInput name="graderNote" maxLength={2000} defaultValue={row.grader_note ?? ''} />
                          </div>
                          <label className="flex h-10 shrink-0 items-center gap-1.5 text-[10.5px] text-ivory/45">
                            <input type="checkbox" name="confirmRegrade" value="true" className="h-3.5 w-3.5 accent-lime" />
                            تأكيد إعادة التصحيح
                          </label>
                          <APrimary>حفظ</APrimary>
                        </form>
                      ) : (
                        <span className="text-[11px] text-ivory/35">الطالب لم يجب على السؤال.</span>
                      )}
                      <form action={gradeAttempt} className="flex items-end gap-2">
                        <input type="hidden" name="attemptId" value={row.attempt_id} />
                        <input type="hidden" name="examId" value={exam.id} />
                        <label className="flex h-10 items-center gap-1.5 text-[10.5px] text-ivory/45">
                          <input type="checkbox" name="confirmRegrade" value="true" className="h-3.5 w-3.5 accent-lime" />
                          تأكيد
                        </label>
                        <button type="submit" className="inline-flex h-10 items-center rounded-2xl border border-ivory/20 px-3 text-[11.5px] text-ivory/70 hover:border-lime">
                          إغلاق المحاولة
                        </button>
                      </form>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </ACard>
        </div>

        <div className="min-w-0 space-y-6">
          <ACard title="إعدادات الاختبار">
            <form action={updateExam} className="space-y-3">
              <input type="hidden" name="id" value={exam.id} />
              <div>
                <ALabel>العنوان</ALabel>
                <AInput name="title" defaultValue={exam.title} required maxLength={200} />
              </div>
              <div>
                <ALabel>الوصف</ALabel>
                <ATextarea name="description" rows={3} defaultValue={exam.description ?? ''} maxLength={1000} />
              </div>
              <div>
                <ALabel>النوع</ALabel>
                <ASelect name="kind" defaultValue={exam.kind}>
                  <option value="mcq">اختيار من متعدد</option>
                  <option value="true_false">صح / خطأ</option>
                  <option value="essay">مقالي</option>
                  <option value="mixed">مختلط</option>
                </ASelect>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <ALabel>المدة</ALabel>
                  <AInput name="durationMinutes" type="number" min={1} defaultValue={exam.duration_minutes ?? ''} />
                </div>
                <div>
                  <ALabel>النجاح %</ALabel>
                  <AInput name="passPercent" type="number" min={0} max={100} defaultValue={exam.pass_percent} />
                </div>
                <div>
                  <ALabel>المحاولات</ALabel>
                  <AInput name="attemptsAllowed" type="number" min={1} defaultValue={exam.attempts_allowed ?? ''} />
                </div>
              </div>
              <div>
                <ALabel hint="فاضي = كل الأسئلة">عدد الأسئلة لكل محاولة</ALabel>
                <AInput name="questionsPerAttempt" type="number" min={1} defaultValue={perAttempt ?? ''} />
                <p className="mt-1 text-[10.5px] leading-5 text-ivory/40">
                  لو حطيت رقم، كل محاولة تسحب العدد ده عشوائي من بنك المادة، والمدة والدرجة تتحسب على أسئلة المحاولة بس.
                </p>
              </div>
              <div>
                <ALabel hint="اختياري">موعد النشر</ALabel>
                <AInput name="publishAt" type="datetime-local" defaultValue={toLocal(exam.publish_at)} />
              </div>
              <div>
                <ALabel hint="اختياري">ظهور الإجابات</ALabel>
                <AInput name="answersVisibleAt" type="datetime-local" defaultValue={toLocal(exam.answers_visible_at)} />
              </div>
              <label className="flex items-center gap-2 text-[11.5px] text-ivory/60">
                <input type="checkbox" name="isPublished" defaultChecked={exam.is_published} className="accent-[#2C48E9]" /> منشور
              </label>
              <APrimary className="w-full">حفظ الإعدادات</APrimary>
            </form>
          </ACard>

          <ACard title="حذف الاختبار">
            {err === 'examhasattempts' ? (
              <p className="mb-3 rounded-2xl bg-rose-500/10 px-3 py-2 text-[11.5px] leading-6 text-rose-200">
                الاختبار ده فيه {attemptCount} محاولة. اضغط «حذف الاختبار» واتأكد إنك موافق على حذف المحاولات معاه.
              </p>
            ) : null}
            {canDelete ? (
              <div className="space-y-2">
                <p className="text-[11.5px] leading-6 text-ivory/55">
                  {attemptCount > 0
                    ? `هيتحذف الاختبار وكل محاولاته (${attemptCount} محاولة) ونتايجهم. الحذف نهائي.`
                    : 'مفيش محاولات على الاختبار ده. الحذف نهائي.'}
                </p>
                <AnimatedDeleteButton
                  action={deleteExam}
                  payload={{ id: exam.id, subjectId: exam.subject_id, confirm: 'true' }}
                  label={attemptCount > 0 ? `حذف الاختبار (${attemptCount} محاولة)` : 'حذف الاختبار'}
                />
              </div>
            ) : null}
          </ACard>
        </div>
      </div>
    </div>
  );
}
