import Link from 'next/link';
import { requireUser } from '../../../lib/session';
import { q } from '../../../lib/db';
import { ArrowLeft } from '../../../components/icons/ArrowLeft';
import { EmptyState } from '../../../components/ui';

export const dynamic = 'force-dynamic';

type Mistake = {
  question_id: string;
  prompt: string;
  kind: string;
  subject_name: string;
  subject_slug: string;
  exam_title: string;
  correct_label: string | null;
  explanation: string | null;
  model_answer: string | null;
  times: string;
  last_at: string;
};

/**
 * بنك الأخطاء: كل سؤال غلطه الطالب في أي اختبار، مرة واحدة لكل سؤال، ومعاه
 * الإجابة الصح والتفسير. الهدف إنه يراجع اللي غلط فيه مش اللي عارفه.
 */
export default async function MistakesPage() {
  const user = await requireUser();

  const rows = await q<Mistake>(
    `select q.id as question_id,
            q.prompt,
            q.kind,
            s.name_ar as subject_name,
            s.slug as subject_slug,
            e.title as exam_title,
            (select o.label from commerce.question_options o where o.question_id = q.id and o.is_correct limit 1) as correct_label,
            q.explanation,
            q.model_answer,
            count(*)::text as times,
            max(a.updated_at)::text as last_at
       from commerce.answers a
       join commerce.attempts t on t.id = a.attempt_id
       join commerce.questions q on q.id = a.question_id
       join commerce.exams e on e.id = q.exam_id
       join commerce.subjects s on s.id = e.subject_id
      where t.user_id = $1 and a.is_correct = false
      group by q.id, q.prompt, q.kind, s.name_ar, s.slug, e.title, q.explanation, q.model_answer
      order by max(a.updated_at) desc
      limit 200`,
    [user.id],
  ).catch(() => []);

  const bySubject = new Map<string, Mistake[]>();
  for (const row of rows) {
    const list = bySubject.get(row.subject_name) ?? [];
    list.push(row);
    bySubject.set(row.subject_name, list);
  }

  return (
    <div className="mx-auto w-full max-w-[820px]">
      <Link href="/home" className="inline-flex items-center gap-1.5 text-[12px] text-muted transition-colors hover:text-ivory">
        <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.7} /> الرئيسية
      </Link>

      <header className="mt-4">
        <h1 className="font-display text-[26px] font-black text-ivory">بنك الأخطاء</h1>
        <p className="mt-2 text-[13px] leading-6 text-ivory/55">
          {rows.length
            ? `${rows.length} سؤال غلطت فيهم — كل واحد ومعاه الإجابة الصح. راجعهم قبل الامتحان.`
            : 'كل سؤال غلطت فيه بيظهر هنا لوحده، مع الإجابة الصح والتفسير.'}
        </p>
      </header>

      {rows.length === 0 ? (
        <div className="mt-8">
          <EmptyState title="مفيش أخطاء لسه" body="أول ما تخلّص اختبار، أي سؤال تغلط فيه هيظهر هنا عشان تراجعه." />
        </div>
      ) : (
        <div className="mt-6 space-y-8">
          {[...bySubject.entries()].map(([subject, list]) => (
            <section key={subject}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-[16.5px] font-bold text-ivory">{subject}</h2>
                <span className="num text-[11px] text-ivory/40">{list.length} سؤال</span>
              </div>
              <ul className="mt-3 space-y-2.5">
                {list.map((m) => (
                  <li key={m.question_id} className="glass-soft rounded-[22px] p-4">
                    <p className="text-[13px] leading-7 text-ivory">{m.prompt}</p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="rounded-full bg-lime/15 px-2.5 py-1 font-semibold text-lime-ink">
                        {m.kind === 'true_false'
                          ? 'الإجابة: صح/غلط'
                          : m.correct_label
                            ? `الإجابة الصح: ${m.correct_label}`
                            : 'إجابة نموذجية'}
                      </span>
                      <span className="text-ivory/35">من اختبار: {m.exam_title}</span>
                      {Number(m.times) > 1 ? <span className="num text-ivory/35">غلطتها {m.times} مرات</span> : null}
                    </div>
                    {m.kind === 'essay' && m.model_answer ? (
                      <p className="mt-2 rounded-2xl bg-tint/[0.05] p-3 text-[12px] leading-7 text-ivory/70">{m.model_answer}</p>
                    ) : null}
                    {m.explanation ? (
                      <p className="mt-2 text-[11.5px] leading-7 text-ivory/55">{m.explanation}</p>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
