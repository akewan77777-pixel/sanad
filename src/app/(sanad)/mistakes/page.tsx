import Link from 'next/link';
import { requireUser } from '../../../lib/session';
import { q } from '../../../lib/db';
import { SanadNav } from '../../../components/sanad-nav';
import { SanadHeader } from '../../../components/sanad-header';
import { Empty, Screen } from '../../../components/sanad/ui';

export const dynamic = 'force-dynamic';

type Mistake = {
  question_id: string; prompt: string; kind: string; subject_name: string; subject_slug: string;
  exam_title: string; correct_label: string | null; explanation: string | null; model_answer: string | null;
  times: string; last_at: string;
};

/* بنك الأخطاء — presentation only. Same query, same grouping by subject, and the
   same four things per question: the correct answer, which exam it came from, how
   many times it was missed, and the explanation or model answer when there is one. */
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

  const line = rows.length === 0
    ? 'مفيش أخطاء مسجلة'
    : `${new Intl.NumberFormat('ar-EG').format(rows.length)} سؤال غلطت فيهم`;

  return (
    <div data-palette="blue" className="sanad-page min-h-dvh" style={{ background: 'var(--ground)' }}>
      <Screen>
        <div className="ref-rise"><SanadHeader line={line} /></div>

        <div className="ref-rise ref-rise-2" style={{ marginTop: 'var(--sp-5)' }}>
          <h1 className="type-heading" style={{ color: '#FFFFFF' }}>بنك الأخطاء</h1>
          <p className="type-caption mt-[var(--sp-2)]" style={{ color: 'hsl(var(--muted-foreground))', lineHeight: 1.6 }}>
            {rows.length
              ? 'كل سؤال غلطت فيه، مرة واحدة، ومعاه الإجابة الصح. راجعهم قبل الامتحان.'
              : 'كل سؤال غلطت فيه بيظهر هنا لوحده، مع الإجابة الصح والتفسير.'}
          </p>
        </div>

        <div className="ref-rise ref-rise-3" style={{ marginTop: 'var(--sp-4)' }}>
          {rows.length === 0 ? (
            <Empty title="مفيش أخطاء لسه" body="أول ما تخلّص اختبار، أي سؤال تغلط فيه هيظهر هنا عشان تراجعه." />
          ) : (
            [...bySubject.entries()].map(([subject, list], si) => (
              <section key={subject} style={{ marginTop: si === 0 ? 0 : 'var(--section-gap)' }}>
                <div className="flex items-baseline justify-between">
                  <h2 className="type-heading" style={{ color: '#FFFFFF' }}>{subject}</h2>
                  <span className="type-micro" style={{ color: 'hsl(var(--muted-foreground))' }}>
                    <span className="sanad-fig">{list.length}</span> سؤال
                  </span>
                </div>
                <div className="mt-[var(--sp-3)] space-y-[var(--sp-2)]">
                  {list.map((m) => (
                    <article key={m.question_id} style={{ background: 'var(--card-fill)', borderRadius: 'var(--r-tile)', padding: 'var(--card-pad)' }}>
                      <p className="type-body" style={{ color: '#FFFFFF', lineHeight: 1.65 }}>{m.prompt}</p>
                      <div className="mt-[var(--sp-2)] flex flex-wrap items-center" style={{ gap: 'var(--sp-2)' }}>
                        <span className="type-micro rounded-[var(--r-pill)]"
                          style={{ padding: 'var(--sp-1) var(--sp-3)', background: 'rgba(63,209,107,.14)', color: '#7BE39B', fontWeight: 700 }}>
                          {m.kind === 'true_false'
                            ? 'الإجابة: صح/غلط'
                            : m.correct_label
                              ? `الإجابة الصح: ${m.correct_label}`
                              : 'إجابة نموذجية'}
                        </span>
                        <span className="type-micro" style={{ color: 'rgba(255,255,255,.4)' }}>من اختبار: {m.exam_title}</span>
                        {Number(m.times) > 1 && (
                          <span className="type-micro" style={{ color: 'rgba(255,255,255,.4)' }}>
                            غلطتها <span className="sanad-fig">{m.times}</span> مرات
                          </span>
                        )}
                      </div>
                      {m.kind === 'essay' && m.model_answer && (
                        <p className="type-caption mt-[var(--sp-2)]" style={{ padding: 'var(--sp-3)', borderRadius: 'var(--r-tile)', background: 'rgba(255,255,255,.04)', color: 'rgba(255,255,255,.72)', lineHeight: 1.6 }}>
                          {m.model_answer}
                        </p>
                      )}
                      {m.explanation && (
                        <p className="type-micro mt-[var(--sp-2)]" style={{ color: 'rgba(255,255,255,.55)', lineHeight: 1.7 }}>
                          {m.explanation}
                        </p>
                      )}
                      <Link href={`/subjects/${m.subject_slug}`} className="type-micro mt-[var(--sp-3)] inline-block" style={{ color: 'hsl(var(--accent))' }}>
                        راجع المادة
                      </Link>
                    </article>
                  ))}
                </div>
              </section>
            ))
          )}
        </div>

        <SanadNav active="الرئيسية" />
      </Screen>
    </div>
  );
}
