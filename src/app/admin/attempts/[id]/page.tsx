import Link from 'next/link';
import { notFound } from 'next/navigation';
import { one, q } from '../../../../lib/db';
import { formatDateTime } from '../../../../lib/format';
import { ACard, AInput, ALabel, APrimary, AdminHeading } from '../../../../components/admin-ui';
import { ArrowLeft } from '../../../../components/icons/ArrowLeft';
import { gradeAnswer, gradeAttempt } from '../../../../lib/admin-actions';
import { requirePerm } from '../../../../lib/session';

export const dynamic = 'force-dynamic';

type AnswerRow = {
  answer_id: string | null;
  question_id: string;
  kind: string;
  prompt: string;
  points: string;
  option_id: string | null;
  bool_answer: boolean | null;
  essay_text: string | null;
  awarded: string | null;
  is_correct: boolean | null;
  grader_note: string | null;
  graded_at: string | null;
  grader: string | null;
  correct_label: string | null;
  chosen_label: string | null;
};

export default async function AttemptPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  await requirePerm('attempts');
  const { id } = await params;
  const { error } = await searchParams;

  const attempt = await one<{
    id: string; exam_id: string; exam_title: string; subject_id: string; subject_name: string;
    student: string; phone: string; status: string; score: string | null; max_score: string | null;
    submitted_at: string | null; started_at: string; graded_at: string | null; grader: string | null;
  }>(
    `select a.id, a.exam_id, e.title as exam_title, s.id as subject_id, s.name_ar as subject_name,
            u.full_name as student, u.phone, a.status, a.score::text as score, a.max_score::text as max_score,
            a.submitted_at::text as submitted_at, a.started_at::text as started_at,
            a.graded_at::text as graded_at, gu.full_name as grader
       from commerce.attempts a
       join commerce.exams e on e.id = a.exam_id
       join commerce.subjects s on s.id = e.subject_id
       join commerce.users u on u.id = a.user_id
       left join commerce.users gu on gu.id = a.graded_by
      where a.id = $1`,
    [id],
  );
  if (!attempt) notFound();

  const answers = await q<AnswerRow>(
    `select ans.id as answer_id, qq.id as question_id, qq.kind, qq.prompt, qq.points::text as points,
            ans.option_id, ans.bool_answer, ans.essay_text, ans.points_awarded::text as awarded,
            ans.is_correct, ans.grader_note, ans.graded_at::text as graded_at, gu.full_name as grader,
            (select o.label from commerce.question_options o where o.id = ans.option_id) as chosen_label,
            (select o.label from commerce.question_options o where o.question_id = qq.id and o.is_correct limit 1) as correct_label
       from commerce.questions qq
       left join commerce.answers ans on ans.question_id = qq.id and ans.attempt_id = $1
       left join commerce.users gu on gu.id = ans.graded_by
      where qq.exam_id = $2
      order by qq.sort_order asc, qq.created_at asc`,
    [id, attempt.exam_id],
  );

  const pending = answers.filter((a) => a.answer_id && a.awarded === null);
  const canClose = attempt.status !== 'graded' || Boolean(error === 'regradeneeded');

  return (
    <div className="mx-auto max-w-[900px]">
      <Link href={`/admin/exams/${attempt.exam_id}`} className="inline-flex items-center gap-1.5 text-[11.5px] text-ivory/45 hover:text-ivory">
        <ArrowLeft className="h-3.5 w-3.5 rotate-180" strokeWidth={1.8} /> {attempt.exam_title}
      </Link>

      <div className="mt-4">
        <AdminHeading title={`تصحيح: ${attempt.student}`} subtitle={`${attempt.subject_name} · ${attempt.phone}`} />
        {error ? (
          <p className="mt-4 rounded-2xl bg-red-500/12 px-4 py-3 text-[12.5px] leading-7 text-red-800 dark:bg-red-500/15 dark:text-red-200">
            {error === 'pointsoutofrange'
              ? 'الدرجة لازم تكون بين صفر والدرجة النهائية للسؤال، ومفيش حاجة اتسجلت.'
              : error === 'ungradedanswers'
                ? 'فيه أسئلة لسه من غير درجة — سجّل درجة كل سؤال الأول.'
                : error === 'regradeneeded'
                  ? 'المحاولة دي معتمدة خلاص. علّم على «تأكيد إعادة التصحيح» لو لازم تغيّر حاجة.'
                  : 'حصل خطأ في البيانات المدخلة.'}
          </p>
        ) : null}
      </div>

      <ACard title="ملخص المحاولة">
        <dl className="grid grid-cols-2 gap-3 text-[11.5px] sm:grid-cols-4">
          <div>
            <dt className="text-ivory/40">الحالة</dt>
            <dd className="mt-1 text-ivory/85">
              {attempt.status === 'graded' ? 'مصحّحة' : attempt.status === 'submitted' ? 'بانتظار التصحيح' : 'شغالة'}
            </dd>
          </div>
          <div>
            <dt className="text-ivory/40">الدرجة الحالية</dt>
            <dd className="num mt-1 text-ivory/85">
              {attempt.score ?? '—'} / {attempt.max_score ?? '—'}
            </dd>
          </div>
          <div>
            <dt className="text-ivory/40">تاريخ التسليم</dt>
            <dd className="num mt-1 text-ivory/85">{formatDateTime(attempt.submitted_at ?? attempt.started_at)}</dd>
          </div>
          <div>
            <dt className="text-ivory/40">آخر تصحيح</dt>
            <dd className="mt-1 text-ivory/85">
              {attempt.grader ? `${attempt.grader}` : '—'}
              {attempt.graded_at ? <span className="num block text-ivory/45">{formatDateTime(attempt.graded_at)}</span> : null}
            </dd>
          </div>
        </dl>
        {pending.length > 0 ? (
          <p className="num mt-4 text-[11.5px] text-amber-600 dark:text-amber-300">{pending.length} سؤال لسه من غير درجة.</p>
        ) : (
          <form action={gradeAttempt} className="mt-4 flex flex-wrap items-end gap-2">
            <input type="hidden" name="attemptId" value={attempt.id} />
            <input type="hidden" name="examId" value={attempt.exam_id} />
            <label className="flex h-10 items-center gap-1.5 text-[10.5px] text-ivory/45">
              <input type="checkbox" name="confirmRegrade" value="true" className="h-3.5 w-3.5 accent-lime" />
              تأكيد إعادة التصحيح
            </label>
            <APrimary>{attempt.status === 'graded' ? 'إعادة اعتماد المحاولة' : 'اعتماد المحاولة وإغلاقها'}</APrimary>
          </form>
        )}
      </ACard>

      <div className="mt-6">
        <ACard title="كل الأسئلة" subtitle="كل سؤال بإجابته ودرجته القصوى والدرجة المسجلة والملاحظة.">
          <ul className="space-y-3">
            {answers.map((a, i) => (
              <li key={a.question_id} className="rounded-2xl bg-tint/[0.04] p-3">
                <p className="text-[12.5px] leading-7 text-ivory/85">
                  <span className="num text-ivory/40">{i + 1}.</span> {a.prompt}
                  <span className="num ms-2 rounded-full bg-tint/[0.06] px-2 py-0.5 text-[10px] text-ivory/50">
                    {a.kind === 'essay' ? 'مقالي' : a.kind === 'true_false' ? 'صح/خطأ' : 'اختيار'}
                  </span>
                </p>

                <p className="mt-2 whitespace-pre-wrap rounded bg-tint/[0.03] p-2 text-[11.5px] leading-6 text-ivory/70">
                  {a.kind === 'essay'
                    ? a.essay_text || 'بدون إجابة'
                    : a.kind === 'true_false'
                      ? a.bool_answer === null
                        ? 'بدون إجابة'
                        : a.bool_answer
                          ? 'صح'
                          : 'خطأ'
                      : a.chosen_label ?? 'بدون إجابة'}
                </p>

                {a.kind !== 'essay' ? (
                  <p className="num mt-1.5 text-[10.5px] text-ivory/40">
                    الإجابة الصحيحة: {a.correct_label === 'true' ? 'صح' : a.correct_label === 'false' ? 'خطأ' : a.correct_label ?? '—'}
                  </p>
                ) : null}

                {a.answer_id ? (
                  <form action={gradeAnswer} className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-end">
                    <input type="hidden" name="answerId" value={a.answer_id} />
                    <input type="hidden" name="examId" value={attempt.exam_id} />
                    <div>
                      <ALabel hint={`من ${a.points}`}>الدرجة</ALabel>
                      <AInput name="points" type="number" step="0.5" min={0} max={Number(a.points)} defaultValue={a.awarded ?? 0} className="w-24" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <ALabel hint="اختياري">ملاحظة على الإجابة</ALabel>
                      <AInput name="graderNote" maxLength={2000} defaultValue={a.grader_note ?? ''} />
                    </div>
                    <label className="flex h-10 shrink-0 items-center gap-1.5 text-[10.5px] text-ivory/45">
                      <input type="checkbox" name="confirmRegrade" value="true" className="h-3.5 w-3.5 accent-lime" />
                      تأكيد
                    </label>
                    <APrimary>حفظ</APrimary>
                  </form>
                ) : (
                  <p className="mt-2 text-[11px] text-ivory/35">الطالب لم يجب على السؤال.</p>
                )}

                {a.awarded !== null ? (
                  <p className="mt-2 rounded-lg bg-emerald-500/10 px-2.5 py-1.5 text-[10.5px] leading-5 text-emerald-700 dark:text-emerald-300">
                    الدرجة {a.awarded} من {a.points}
                    {a.grader ? ` · ${a.grader}` : ''}
                    {a.graded_at ? ` · ${formatDateTime(a.graded_at)}` : ''}
                    {a.grader_note ? ` · ${a.grader_note}` : ''}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        </ACard>
      </div>
    </div>
  );
}
