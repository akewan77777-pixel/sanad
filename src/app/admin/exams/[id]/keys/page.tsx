import Link from 'next/link';
import { notFound } from 'next/navigation';
import { one, q } from '../../../../../lib/db';
import { setAnswerKey } from '../../../../../lib/admin-actions';
import { formatDateTime } from '../../../../../lib/format';

export const dynamic = 'force-dynamic';

type Question = {
  id: string;
  kind: string;
  prompt: string;
  points: string;
  sort_order: number;
  model_answer: string | null;
  options: { id: string; label: string; is_correct: boolean; sort_order: number }[] | null;
};

export default async function AnswerKeys({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const exam = await one<{ id: string; title: string; subject_name: string }>(
    `select e.id, e.title, s.name_ar as subject_name from commerce.exams e join commerce.subjects s on s.id = e.subject_id where e.id = $1`,
    [id],
  );
  if (!exam) notFound();

  const questions = await q<Question>(
    `select q.id, q.kind, q.prompt, q.points::text as points, q.sort_order, q.model_answer,
            (select json_agg(json_build_object('id', o.id, 'label', o.label, 'is_correct', o.is_correct, 'sort_order', o.sort_order) order by o.sort_order)
               from commerce.question_options o where o.question_id = q.id) as options
       from commerce.questions q where q.exam_id = $1 order by q.sort_order`,
    [id],
  );

  // «بلاغات الطلاب»: the questions students flagged, busiest first
  const reported = await q<{ id: string; prompt: string; kind: string; value: unknown }>(
    `select q.id, q.prompt, q.kind, st.value
       from commerce.settings st
       join commerce.questions q on q.id = (replace(st.key, 'qreport.', ''))::uuid
      where st.key like 'qreport.%' and q.exam_id = $1
        and jsonb_array_length(coalesce(st.value->'reports', '[]'::jsonb)) > 0
        and coalesce(st.value->>'closedAt', '') = ''`,
    [id],
  );
  const reports = reported
    .map((row) => {
      const v = (row.value ?? {}) as { reports?: { at: string; reason: string; note: string; name: string }[] };
      return { ...row, items: Array.isArray(v.reports) ? v.reports : [] };
    })
    .sort((a, b) => b.items.length - a.items.length);

  const changed = await q<{ n: string; last: string | null }>(
    `select count(*)::text as n, max(created_at)::text as last
       from commerce.audit_log
      where action = 'admin.answer_key_changed' and meta->>'examId' = $1`,
    [id],
  );
  const changedCount = Number(changed[0]?.n ?? 0);

  const mcq = questions.filter((question) => question.kind === 'mcq');
  const kindLabel: Record<string, string> = { mcq: 'اختيار من متعدد', true_false: 'صح / خطأ', essay: 'مقالي' };

  return (
    <div className="mx-auto max-w-[900px]">
      <div className="mb-4 flex items-center justify-between gap-3">
        <Link href={`/admin/exams/${id}`} className="text-[11.5px] text-ivory/50 hover:text-ivory">← رجوع للاختبار</Link>
        <span className="num rounded-full border border-tint/15 px-3 py-1 text-[10.5px] text-ivory/60">
          اتعدّل {changedCount} سؤال
        </span>
      </div>

      {reports.length > 0 ? (
        <section className="mb-6 rounded-[24px] border border-amber-300/25 bg-amber-300/[0.06] p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-[14px] font-semibold text-ivory">بلاغات الطلاب</h2>
            <span className="num rounded-full bg-amber-300/15 px-2.5 py-1 text-[10.5px] text-amber-200">
              {reports.length} سؤال
            </span>
          </div>
          <ul className="space-y-3">
            {reports.map((r) => {
              const options = questions.find((question) => question.id === r.id)?.options ?? [];
              const reasonLabel: Record<string, string> = {
                no_correct: 'الإجابة الصحيحة مش موجودة',
                wrong_key: 'المفتاح غلط',
                incomplete: 'السؤال ناقص',
                unclear: 'مش واضح',
              };
              return (
                <li key={r.id} className="rounded-2xl bg-obsidian/40 p-3">
                  <p className="text-[12px] leading-7 text-ivory/85">{r.prompt.slice(0, 220)}</p>
                  <ul className="mt-2 space-y-1">
                    {r.items.slice(-4).map((it, i) => (
                      <li key={`${r.id}-${i}`} className="text-[10.5px] leading-6 text-ivory/50">
                        <span className="text-amber-200">{reasonLabel[it.reason] ?? it.reason}</span>
                        {it.note ? ` — «${it.note}»` : ''} <span className="text-ivory/30">· {it.name}</span>
                      </li>
                    ))}
                  </ul>
                  <form action={setAnswerKey} className="mt-2.5 flex flex-wrap items-center gap-2">
                    <input type="hidden" name="questionId" value={r.id} />
                    <select name="optionId" defaultValue={options.find((o) => o.is_correct)?.id ?? ''} className="h-9 rounded-full bg-tint/[0.08] px-3 text-[11px] text-ivory">
                      {options.map((o) => (
                        <option key={o.id} value={o.id} className="bg-obsidian">
                          {o.label.slice(0, 60)}{o.is_correct ? ' ✓ (الحالي)' : ''}
                        </option>
                      ))}
                    </select>
                    <button type="submit" className="h-9 rounded-full bg-lime px-3.5 text-[11px] font-semibold text-obsidian">
                      صحّح المفتاح
                    </button>
                  </form>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <header className="mb-5">
        <p className="text-[11px] tracking-[0.18em] text-lime-ink/70">مفاتيح الإجابات</p>
        <h1 className="mt-1 font-display text-[24px] font-black text-ivory">{exam.title}</h1>
        <p className="mt-1.5 text-[12px] leading-6 text-ivory/55">
          {exam.subject_name} · {questions.length} سؤال ({mcq.length} اختيار من متعدد). المفتاح الحالي معلّم بالأخضر؛ اختار اختيار تاني واضغط «حفظ المفتاح» — الحفظ فوري وبيتسجل في سجل الإدارة.
        </p>
      </header>

      <ul className="space-y-3">
        {questions.map((question) => {
          const options = question.options ?? [];
          const current = options.find((o) => o.is_correct);
          return (
            <li key={question.id} className="glass rounded-[22px] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="num text-[10.5px] text-ivory/40">
                  سؤال {question.sort_order} · {kindLabel[question.kind] ?? question.kind} · {question.points} درجة
                </span>
                <span className={`rounded-full px-2 py-0.5 text-[9.5px] font-bold ${current ? 'bg-emerald-400/15 text-emerald-700 dark:text-emerald-300' : 'bg-amber-400/15 text-amber-700 dark:text-amber-300'}`}>
                  {current ? 'المفتاح محدّد' : 'مفيش مفتاح'}
                </span>
              </div>

              <p className="mt-2 text-[13px] leading-7 text-ivory">{question.prompt}</p>

              {options.length === 0 ? (
                <p className="mt-2 rounded-2xl bg-tint/[0.04] px-3 py-2 text-[11px] text-ivory/50">
                  {question.kind === 'essay'
                    ? `سؤال مقالي بيتصحح يدوي. الإجابة النموذجية: ${question.model_answer ?? 'غير محددة'}`
                    : 'مفيش اختيارات مسجّلة للسؤال ده.'}
                </p>
              ) : (
                <form action={setAnswerKey} className="mt-3 space-y-2">
                  <input type="hidden" name="questionId" value={question.id} />
                  {options.map((option) => (
                    <label
                      key={option.id}
                      className={`flex cursor-pointer items-center gap-2.5 rounded-2xl border px-3 py-2 text-[12.5px] transition-colors ${
                        option.is_correct
                          ? 'border-emerald-400/40 bg-emerald-400/10 text-ivory'
                          : 'border-tint/12 text-ivory/70 hover:border-tint/25'
                      }`}
                    >
                      <input
                        type="radio"
                        name="optionId"
                        value={option.id}
                        defaultChecked={option.is_correct}
                        className="h-3.5 w-3.5 accent-[#244BFF]"
                      />
                      <span className="min-w-0 flex-1">{option.label}</span>
                      {option.is_correct ? <span className="text-[9.5px] font-bold text-emerald-600 dark:text-emerald-300">المفتاح</span> : null}
                    </label>
                  ))}
                  <div className="flex items-center gap-2 pt-1">
                    <button type="submit" className="rounded-full bg-gradient-to-l from-plum to-[#244BFF] px-4 py-1.5 text-[11.5px] font-bold text-white">
                      حفظ المفتاح
                    </button>
                    <span className="text-[10px] text-ivory/35">بيتحفظ فورًا بعد التأكيد</span>
                  </div>
                </form>
              )}
            </li>
          );
        })}
      </ul>

      <p className="num mt-6 text-[10.5px] text-ivory/35">
        آخر تعديل مفتاح: {changed[0]?.last ? formatDateTime(changed[0].last) : 'لسه مفيش تعديل'}
      </p>
    </div>
  );
}
