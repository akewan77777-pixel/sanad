import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from '../../../../components/icons/ArrowLeft';
import { Clock } from '../../../../components/icons/Clock';
import { ListChecks } from '../../../../components/icons/ListChecks';
import { Target } from '../../../../components/icons/Target';
import { Repeat } from '../../../../components/icons/Repeat';
import { Eye } from '../../../../components/icons/Eye';
import { requireUser } from '../../../../lib/session';
import { one, q } from '../../../../lib/db';
import { formatDateTime } from '../../../../lib/format';
import { Badge } from '../../../../components/ui';
import { StartExamButton } from '../../../../components/start-exam-button';


export const dynamic = 'force-dynamic';

const kindLabel: Record<string, string> = { mcq: 'اختيار من متعدد', true_false: 'صح / خطأ', essay: 'مقالي', mixed: 'مختلط' };

export default async function ExamIntroPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ limit?: string; expired?: string }> }) {
  const { id: examId } = await params;
  const { limit, expired } = await searchParams;
  const user = await requireUser();

  const exam = await one<{
    id: string;
    title: string;
    description: string | null;
    kind: string;
    duration_minutes: number | null;
    pass_percent: number;
    attempts_allowed: number | null;
    answers_visible_at: string | null;
    is_published: boolean;
    subject_name: string;
    subject_slug: string;
    accent: string;
  }>(
    `select e.id, e.title, e.description, e.kind, e.duration_minutes, e.pass_percent, e.attempts_allowed, e.answers_visible_at, e.is_published,
            s.name_ar as subject_name, s.slug as subject_slug, s.accent
       from commerce.exams e join commerce.subjects s on s.id = e.subject_id
      where e.id = $1
        and ((e.is_published and (e.publish_at is null or e.publish_at <= now())) or $2)`,
    [examId, user.role === 'admin'],
  );
  if (!exam) notFound();

  const [counts, attempts, open] = await Promise.all([
    one<{ questions: string; points: string }>(
      `select count(*)::text as questions, coalesce(sum(points),0)::text as points from commerce.questions where exam_id = $1`,
      [examId],
    ),
    q<{ id: string; submitted_at: string | null; score: string | null; max_score: string | null; status: string }>(
      `select id, submitted_at::text as submitted_at, score::text as score, max_score::text as max_score, status
         from commerce.attempts where exam_id = $1 and user_id = $2 and status <> 'in_progress'
        order by submitted_at desc limit 5`,
      [examId, user.id],
    ),
    one<{ id: string }>(
      `select a.id from commerce.attempts a join commerce.exams e on e.id = a.exam_id
        where a.exam_id = $1 and a.user_id = $2 and a.status = 'in_progress'
          and (e.duration_minutes is null or a.started_at + (e.duration_minutes * interval '1 minute') > now())
        order by a.started_at desc limit 1`,
      [examId, user.id],
    ),
  ]);

  const usedAll = Boolean(exam.attempts_allowed && attempts.length >= exam.attempts_allowed);

  return (
    <div className="mx-auto max-w-[900px]">
      <Link href="/exams" className="inline-flex items-center gap-1.5 text-[12px] text-muted transition-colors hover:text-ivory">
        <ArrowLeft className="h-3.5 w-3.5 rotate-180" strokeWidth={1.8} /> الاختبارات
      </Link>

      <section className="glass bevel relative mt-6 overflow-hidden rounded-[30px] px-6 py-7 sm:px-8 sm:py-9">
        <p className="eyebrow">{exam.subject_name} · {kindLabel[exam.kind] ?? exam.kind}</p>
        <h1 className="mt-3 font-display text-[clamp(1.5rem,3.6vw,2.2rem)] font-semibold leading-tight text-ivory">{exam.title}</h1>
        {exam.description ? <p className="mt-3 max-w-[62ch] text-[13.5px] leading-8 text-graphite">{exam.description}</p> : null}

        <div className="mt-6 flex flex-wrap items-center gap-2">
          <span className="chip num"><ListChecks className="h-3.5 w-3.5 text-lime-ink" /> {counts?.questions ?? 0} سؤال · {counts?.points ?? 0} درجة</span>
          <span className="chip num"><Clock className="h-3.5 w-3.5 text-lime-ink" /> {exam.duration_minutes ? `${exam.duration_minutes} دقيقة` : 'بدون مؤقت'}</span>
          <span className="chip num"><Target className="h-3.5 w-3.5 text-lime-ink" /> النجاح {exam.pass_percent}%</span>
          <span className="chip num"><Repeat className="h-3.5 w-3.5 text-lime-ink" /> {exam.attempts_allowed ? `${exam.attempts_allowed} محاولة كحد أقصى` : 'محاولات غير محدودة'}</span>
          <span className="chip num"><Eye className="h-3.5 w-3.5 text-lime-ink" /> {exam.answers_visible_at ? `الإجابات تظهر ${formatDateTime(exam.answers_visible_at)}` : 'الإجابات تظهر بعد التصحيح'}</span>
        </div>

        <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-tint/12 pt-6">
          {open ? (
            <Link
              href={`/exams/${exam.id}/attempt/${open.id}`}
              className="btn-primary inline-flex h-11 items-center gap-2 rounded-full px-5 text-[13.5px] font-semibold transition-transform duration-300 hover:scale-[1.01]"
            >
              استكمال المحاولة المفتوحة
              <ArrowLeft className="h-4 w-4" strokeWidth={2} />
            </Link>
          ) : usedAll ? (
            <span className="text-[12.5px] text-muted">استنفدت محاولاتك في هذا الاختبار.</span>
          ) : !exam.is_published ? (
            <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1.5 text-[11.5px] font-semibold text-amber-200">
              الاختبار مخفي — دي معاينة للأدمن بس، الطالب مش شايفها
            </span>
          ) : (
            <StartExamButton examId={exam.id} />
          )}
        </div>

        {expired ? (
          <p className="mt-5 rounded-2xl border border-lavender/30 bg-lavender/10 px-3.5 py-2.5 text-[12.5px] leading-7 text-ivory">
            انتهى وقت المحاولة السابقة قبل ما تسجّل أي إجابة، فمش محسوبة عليك. تقدر تبدأ محاولة جديدة من هنا.
          </p>
        ) : null}

        {limit ? (
          <p className="mt-5 rounded-2xl border border-lavender/30 bg-lavender/10 px-3.5 py-2.5 text-[12.5px] text-ivory">
            وصلت إلى الحد الأقصى من المحاولات المسموح بها في هذا الاختبار.
          </p>
        ) : null}
      </section>

      {attempts.length > 0 ? (
        <section className="mt-8">
          <h2 className="mb-3 font-display text-[17px] font-medium text-ivory">محاولاتك السابقة</h2>
          <ul className="glass overflow-hidden rounded-[26px]">
            {attempts.map((a, i) => {
              const pct = a.max_score && Number(a.max_score) > 0 ? Math.round((Number(a.score ?? 0) / Number(a.max_score)) * 100) : null;
              const passed = pct !== null && pct >= exam.pass_percent;
              return (
                <li key={a.id} className={`flex flex-wrap items-center justify-between gap-3 px-5 py-4 ${i > 0 ? '' : ''}`}>
                  <span className="num text-[12px] text-muted">{formatDateTime(a.submitted_at)}</span>
                  <span className="flex items-center gap-2.5">
                    {a.status === 'submitted' ? <Badge tone="gold">بانتظار التصحيح</Badge> : null}
                    {pct !== null ? (
                      <span className={`num rounded-full border px-2.5 py-1 text-[12px] font-semibold ${passed ? 'border-emerald/30 bg-emerald/10 text-emerald' : 'border-coral/30 bg-coral/10 text-coral'}`}>
                        {pct}%
                      </span>
                    ) : null}
                    <Link
                      href={`/exams/${exam.id}/result/${a.id}`}
                      className="inline-flex items-center gap-1 rounded-full bg-tint/[0.08] px-3 py-1.5 text-[11.5px] font-semibold text-ivory transition-colors hover:bg-tint/[0.14]"
                    >
                      النتيجة
                      <ArrowLeft className="h-3 w-3" strokeWidth={2.2} />
                    </Link>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
