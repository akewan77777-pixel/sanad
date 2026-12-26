import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Clock, Eye, ListChecks, Repeat, Target } from 'lucide-react';
import { requireUser } from '../../../../lib/session';
import { one, q } from '../../../../lib/db';
import { formatDateTime } from '../../../../lib/format';
import { StartExamButton } from '../../../../components/start-exam-button';
import { Back, Screen } from '../../../../components/sanad/ui';

export const dynamic = 'force-dynamic';

const kindLabel: Record<string, string> = { mcq: 'اختيار من متعدد', true_false: 'صح / خطأ', essay: 'مقالي', qa: 'سؤال وجواب', mixed: 'مختلط' };

/* الاختبار — presentation only. Same three queries (the exam with the admin
   preview rule, its counts, the last five finished attempts, the open attempt),
   the same rules: continue an open attempt, stop at the attempt limit, warn the
   admin about an unpublished exam, explain an expired or a capped attempt, and
   show each past attempt with its percentage and its way to the result. */
export default async function ExamIntroPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ limit?: string; expired?: string }>;
}) {
  const { id: examId } = await params;
  const { limit, expired } = await searchParams;
  const user = await requireUser();

  const exam = await one<{
    id: string; title: string; description: string | null; kind: string; duration_minutes: number | null;
    pass_percent: number; attempts_allowed: number | null; answers_visible_at: string | null;
    is_published: boolean; subject_name: string; subject_slug: string; accent: string;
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

  const facts = [
    { Icon: ListChecks, text: `${counts?.questions ?? 0} سؤال · ${counts?.points ?? 0} درجة` },
    { Icon: Clock, text: exam.duration_minutes ? `${exam.duration_minutes} دقيقة` : 'بدون مؤقت' },
    { Icon: Target, text: `النجاح ${exam.pass_percent}٪` },
    { Icon: Repeat, text: exam.attempts_allowed ? `${exam.attempts_allowed} محاولة كحد أقصى` : 'محاولات غير محدودة' },
    { Icon: Eye, text: exam.answers_visible_at ? `الإجابات تظهر ${formatDateTime(exam.answers_visible_at)}` : 'الإجابات تظهر بعد التصحيح' },
  ];

  return (
    <div data-palette="blue" className="sanad-page min-h-dvh" style={{ background: 'var(--ground)' }}>
      <Screen>
        <div className="ref-rise">
          <Back href="/exams" title={exam.title} sub={`${exam.subject_name} · ${kindLabel[exam.kind] ?? exam.kind}`} />
        </div>

        {exam.description && (
          <p className="ref-rise ref-rise-2 type-caption mt-[var(--sp-3)]" style={{ color: 'rgba(255,255,255,.62)', lineHeight: 1.65 }}>
            {exam.description}
          </p>
        )}

        <div className="ref-rise ref-rise-3 flex flex-wrap" style={{ marginTop: 'var(--sp-4)', gap: 'var(--sp-2)' }}>
          {facts.map(({ Icon, text }) => (
            <span key={text} className="type-micro flex items-center rounded-[var(--r-pill)]"
              style={{ height: 'var(--sp-8)', paddingInline: 'var(--sp-3)', gap: 'var(--sp-2)', background: 'var(--card-fill)', color: 'rgba(255,255,255,.8)' }}>
              <Icon size={14} strokeWidth={2} style={{ color: 'hsl(var(--accent))' }} />
              {text}
            </span>
          ))}
        </div>

        <div className="ref-rise ref-rise-4" style={{ marginTop: 'var(--sp-5)' }}>
          {open ? (
            <Link href={`/exams/${exam.id}/attempt/${open.id}`}
              className="type-title flex w-full items-center justify-center rounded-[var(--r-pill)]"
              style={{ height: 'var(--btn-h)', background: 'hsl(var(--accent))', color: '#FFFFFF' }}>
              استكمال المحاولة المفتوحة
            </Link>
          ) : usedAll ? (
            <p className="type-caption text-center" style={{ color: 'hsl(var(--muted-foreground))' }}>
              استنفدت محاولاتك في هذا الاختبار.
            </p>
          ) : !exam.is_published ? (
            <p className="type-caption text-center" style={{ padding: 'var(--sp-3)', borderRadius: 'var(--r-tile)', background: 'rgba(245,179,42,.12)', border: '1px solid rgba(245,179,42,.34)', color: '#F5C462' }}>
              الاختبار مخفي — دي معاينة للأدمن بس، الطالب مش شايفها
            </p>
          ) : (
            <StartExamButton examId={exam.id} />
          )}
        </div>

        {expired && (
          <p className="type-caption mt-[var(--sp-4)]" style={{ padding: 'var(--sp-3) var(--sp-4)', borderRadius: 'var(--r-tile)', background: 'rgba(49,108,241,.12)', border: '1px solid rgba(49,108,241,.35)', color: '#C9D8FF', lineHeight: 1.6 }}>
            انتهى وقت المحاولة السابقة قبل ما تسجّل أي إجابة، فمش محسوبة عليك. تقدر تبدأ محاولة جديدة من هنا.
          </p>
        )}

        {limit && (
          <p className="type-caption mt-[var(--sp-4)]" style={{ padding: 'var(--sp-3) var(--sp-4)', borderRadius: 'var(--r-tile)', background: 'rgba(49,108,241,.12)', border: '1px solid rgba(49,108,241,.35)', color: '#C9D8FF' }}>
            وصلت إلى الحد الأقصى من المحاولات المسموح بها في هذا الاختبار.
          </p>
        )}

        {attempts.length > 0 && (
          <section style={{ marginTop: 'var(--section-gap)' }}>
            <h2 className="type-heading" style={{ color: '#FFFFFF' }}>محاولاتك السابقة</h2>
            <div className="mt-[var(--sp-3)] overflow-hidden divide-y divide-[rgba(255,255,255,.07)]"
              style={{ background: 'var(--card-fill)', borderRadius: 'var(--r-tile)' }}>
              {attempts.map((a, i) => {
                const pct = a.max_score && Number(a.max_score) > 0 ? Math.round((Number(a.score ?? 0) / Number(a.max_score)) * 100) : null;
                const passed = pct !== null && pct >= exam.pass_percent;
                return (
                  <div key={a.id} className="flex items-center justify-between"
                    style={{ padding: i === 0 ? 'var(--sp-4) var(--card-pad) var(--sp-3)' : 'var(--sp-3) var(--card-pad)', gap: 'var(--sp-3)', minHeight: 'var(--row-h-sm)' }}>
                    <span className="type-micro" style={{ color: 'hsl(var(--muted-foreground))' }}>{formatDateTime(a.submitted_at)}</span>
                    <span className="flex items-center" style={{ gap: 'var(--sp-2)' }}>
                      {a.status === 'submitted' && (
                        <span className="type-micro rounded-[var(--r-pill)]" style={{ padding: 'var(--sp-1) var(--sp-3)', background: 'rgba(245,179,42,.14)', color: '#F5C462' }}>بانتظار التصحيح</span>
                      )}
                      {pct !== null && (
                        <span className="sanad-fig type-body" style={{ color: passed ? '#7BE39B' : '#FF9A9D' }}>{pct}٪</span>
                      )}
                      <Link href={`/exams/${exam.id}/result/${a.id}`} className="type-micro rounded-[var(--r-pill)]"
                        style={{ padding: 'var(--sp-1) var(--sp-3)', background: 'rgba(255,255,255,.08)', color: '#FFFFFF' }}>
                        النتيجة
                      </Link>
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <p className="type-micro mt-[var(--sp-5)] text-center" style={{ color: 'rgba(255,255,255,.32)' }}>
          {counts?.questions ?? 0} سؤال · {counts?.points ?? 0} درجة
        </p>
      </Screen>
    </div>
  );
}
