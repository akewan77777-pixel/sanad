import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '../../../../../lib/session';
import { one, q } from '../../../../../lib/db';
import { ArrowLeft } from '../../../../../components/icons/ArrowLeft';
import { QuickQuiz, type QuickQuestion } from '../../../../../components/quick-quiz';
import { SHARE_CARD } from '../../../../../lib/features';
import { slugVariants } from '../../../../../lib/slug';

export const dynamic = 'force-dynamic';

export default async function QuizPage({ params }: { params: Promise<{ slug: string }> }) {
  if (!SHARE_CARD) notFound();
  await requireUser();
  const { slug: rawSlug } = await params;
  const slug = slugVariants(rawSlug);
  const subject = await one<{ id: string; slug: string; name_ar: string }>(
    `select id, slug, name_ar from commerce.subjects where slug = any($1::text[]) and is_published limit 1`,
    [slug],
  );
  if (!subject) notFound();

  const rows = await q<{
    id: string;
    kind: 'mcq' | 'true_false';
    prompt: string;
    points: string;
    options: { id: string; label: string; correct: boolean }[] | null;
  }>(
    `select q.id, q.kind, q.prompt, q.points::text as points,
            (select json_agg(json_build_object('id', o.id, 'label', o.label, 'correct', o.is_correct) order by o.sort_order)
               from commerce.question_options o where o.question_id = q.id) as options
       from commerce.questions q
       join commerce.exams e on e.id = q.exam_id
      where e.subject_id = $1 and e.is_published and q.kind in ('mcq','true_false')
      order by random() limit 10`,
    [subject.id],
  );

  const questions: QuickQuestion[] = rows
    .filter((r) => Array.isArray(r.options) && r.options.length > 0)
    .map((r) => ({ id: r.id, kind: r.kind, prompt: r.prompt, points: Number(r.points), options: r.options ?? [] }));

  return (
    <div className="mx-auto max-w-[720px]">
      <Link href={`/subjects/${subject.slug}`} className="inline-flex items-center gap-1.5 text-[12px] text-muted hover:text-ivory">
        <ArrowLeft className="h-3.5 w-3.5 rotate-180" strokeWidth={1.8} /> {subject.name_ar}
      </Link>
      <h1 className="mt-5 font-display text-[24px] font-black text-ivory">كويز ٦٠ ثانية</h1>
      <p className="mt-2 text-[12.5px] leading-7 text-soft">
        أسئلة عشوائية من {subject.name_ar}. الإجابة الغلط مش بتوقف الوقت — جرّب وقيس نفسك بسرعة.
      </p>
      <div className="mt-6">
        <QuickQuiz subject={subject.name_ar} questions={questions} />
      </div>
    </div>
  );
}
