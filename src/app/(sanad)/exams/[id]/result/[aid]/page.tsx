import { BRAND } from '@/lib/brand';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from '../../../../../../components/icons/ArrowLeft';
import { Medal } from '../../../../../../components/icons/Medal';
import { Check } from '../../../../../../components/icons/Check';
import { X } from '../../../../../../components/icons/X';
import { requireUser } from '../../../../../../lib/session';
import { one, q } from '../../../../../../lib/db';
import { questionsPerAttempt, attemptQuestionIds } from '../../../../../../lib/exam-sampling';
import { formatDateTime } from '../../../../../../lib/format';
import { Badge } from '../../../../../../components/ui';
import { ShareSheet } from '../../../../../../components/share-sheet';
import { ShareResult } from '../../../../../../components/share-result';
import { ReportQuestion } from '../../../../../../components/report-question';
import { EIGHT, SHARE_CARD } from '../../../../../../lib/features';
import { Back } from '../../../../../../components/sanad/ui';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 25;

export default async function ResultPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; aid: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { id: examId, aid: attemptId } = await params;
  const { page: pageParam } = await searchParams;
  const user = await requireUser();
  const page = Math.max(1, Number.parseInt(pageParam ?? '1', 10) || 1);

  const attempt = await one<{
    id: string;
    status: string;
    score: string | null;
    max_score: string | null;
    submitted_at: string | null;
    pass_percent: number;
    answers_visible_at: string | null;
    title: string;
    subject_name: string;
    subject_slug: string;
  }>(
    `select a.id, a.status, a.score::text as score, a.max_score::text as max_score, a.submitted_at::text as submitted_at,
            e.pass_percent, e.answers_visible_at, e.title, s.name_ar as subject_name, s.slug as subject_slug
       from commerce.attempts a
       join commerce.exams e on e.id = a.exam_id
       join commerce.subjects s on s.id = e.subject_id
      where a.id = $1 and a.exam_id = $2 and a.user_id = $3`,
    [attemptId, examId, user.id],
  );
  if (!attempt) notFound();

  // an exam that draws part of its bank shows only this attempt's questions
  const drawnIds = await attemptQuestionIds(attemptId, examId, await questionsPerAttempt(examId));

  const canSeeAnswers = !attempt.answers_visible_at || new Date(attempt.answers_visible_at).getTime() <= Date.now() || user.role === 'admin';
  const score = Number(attempt.score ?? 0);
  const max = Number(attempt.max_score ?? 0);
  const pct = max > 0 ? Math.round((score / max) * 100) : 0;
  const passed = pct >= attempt.pass_percent;

  const totalQuestions = canSeeAnswers
    ? Number(
        (
          await one<{ n: string }>(
            `select count(*)::text as n from commerce.questions q where q.exam_id = $1 and ($2::uuid[] is null or q.id = any($2::uuid[]))`,
            [examId, drawnIds],
          )
        )?.n ?? 0,
      )
    : 0;
  const pageCount = Math.max(1, Math.ceil(totalQuestions / PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const offset = (current - 1) * PAGE_SIZE;

  const rows = canSeeAnswers
    ? await q<{
        id: string;
        prompt: string;
        kind: string;
        points: string;
        explanation: string | null;
        model_answer: string | null;
        option_id: string | null;
        bool_answer: boolean | null;
        essay_text: string | null;
        is_correct: boolean | null;
        points_awarded: string | null;
        correct_option: string | null;
        correct_label: string | null;
        chosen_label: string | null;
      }>(
        `select q.id, q.prompt, q.kind, q.points::text as points, q.explanation, q.model_answer,
                a.option_id, a.bool_answer, a.essay_text, a.is_correct, a.points_awarded::text as points_awarded,
                (select o.id from commerce.question_options o where o.question_id = q.id and o.is_correct limit 1)::text as correct_option,
                (select o.label from commerce.question_options o where o.question_id = q.id and o.is_correct limit 1) as correct_label,
                (select o.label from commerce.question_options o where o.id = a.option_id) as chosen_label
           from commerce.questions q
           left join commerce.answers a on a.question_id = q.id and a.attempt_id = $1
          where q.exam_id = $2 and ($5::uuid[] is null or q.id = any($5::uuid[]))
          order by q.sort_order asc
          limit $3 offset $4`,
        [attemptId, examId, PAGE_SIZE, offset, drawnIds],
      )
    : [];

  return (
    <div data-palette="blue" className="sanad-page min-h-dvh" style={{ background: 'var(--ground)' }}>
      <main className="relative mx-auto min-h-dvh w-full max-w-[430px] overflow-x-hidden" style={{ padding: 'var(--row-gap) var(--page-margin) var(--sp-6)' }}>
      <Back href={`/exams/${examId}`} title={attempt.title} sub={attempt.subject_name} />

      <section className="relative mt-[var(--sp-4)] grid overflow-hidden rounded-[var(--r-tile)] px-4 py-4" style={{ background: 'var(--card-fill)', gridTemplateColumns: '1fr auto', alignItems: 'center', gap: 'var(--sp-4)' }}>
        <div>
          <p className="eyebrow">{attempt.subject_name}</p>
          <h1 className="mt-3 font-display text-[clamp(1.5rem,3.4vw,2.1rem)] font-semibold leading-tight text-ivory">{attempt.title}</h1>
          <p className="num mt-2 text-[11.5px] text-muted">تم التسليم {formatDateTime(attempt.submitted_at)}</p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {attempt.status === 'submitted' ? <Badge tone="gold">الأسئلة المقالية بانتظار تصحيح الإدارة</Badge> : <Badge tone={passed ? 'emerald' : 'danger'}>{passed ? 'ناجح' : 'لم تجتز'}</Badge>}
            {SHARE_CARD && attempt.status !== 'submitted' && max > 0 ? (
              <ShareResult
                pct={pct}
                score={score}
                max={max}
                subject={attempt.subject_name}
                title={attempt.title}
                passed={passed}
                who={user.full_name}
              />
            ) : null}
            {passed && attempt.status === 'graded' ? (
              <Link
                href={`/certificates/${attemptId}`}
                className="group inline-flex h-11 items-center gap-2 rounded-full bg-[linear-gradient(135deg,#F6D68A_0%,#D9B36A_45%,#B8862F_100%)] px-5 text-[12.5px] font-black text-[#2A1B06] shadow-[0_10px_26px_-10px_rgba(217,179,106,0.85),inset_0_1px_0_rgba(255,255,255,0.6)] transition-transform duration-200 hover:scale-[1.03] active:scale-[0.96]"
              >
                <Medal className="h-4 w-4" strokeWidth={2.2} />
                شهادة إتمام
              </Link>
            ) : null}
          </div>
        </div>
        <div className="relative overflow-hidden rounded-[var(--r-tile)] px-4 py-4 text-center" style={{ background: 'hsl(var(--accent))', minWidth: 104 }}>
          <p className="sanad-fig" style={{ color: '#FFFFFF', fontSize: 34, lineHeight: 1, fontWeight: 700 }}>{pct}%</p>
          <p className="num mt-2 text-[11.5px] text-ivory/85">{score} من {max} درجة</p>
          <p className="num mt-1 text-[10.5px] text-ivory/70">النجاح {attempt.pass_percent}%</p>
        </div>
      </section>

      {!canSeeAnswers ? (
        <p className="glass mt-6 rounded-[24px] px-5 py-4 text-[12.5px] leading-7 text-ivory">
          تظهر الإجابات الصحيحة بعد {formatDateTime(attempt.answers_visible_at)} حسب إعدادات الإدارة.
        </p>
      ) : (
        <ul className="mt-6 space-y-3">
          {rows.map((r, i) => {
            const points = Number(r.points);
            const awarded = r.points_awarded === null ? null : Number(r.points_awarded);
            const ok = r.is_correct === true;
            return (
              <li key={r.id} className="rounded-[var(--r-tile)] px-4 py-4" style={{ background: 'var(--card-fill)' }}>
                <div className="flex items-start justify-between gap-4">
                  <span className="flex items-center gap-2">
                    <p className="num rounded-full border border-tint/15 bg-tint/[0.06] px-2.5 py-1 text-[10.5px] text-graphite">سؤال {offset + i + 1} · {points} درجة</p>
                    {EIGHT ? <ShareSheet compact label="شارك السؤال" title={r.prompt} subtitle={`${attempt.subject_name} · ${BRAND.name}`} url={`${BRAND.siteUrl}/exams/${examId}`} /> : null}
                    <ReportQuestion questionId={r.id} />
                  </span>
                  {(r.kind === 'essay' || r.kind === 'qa') ? (
                    <Badge tone="gold">تصحيح يدوي</Badge>
                  ) : ok ? (
                    <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold" style={{ background: 'rgba(63,209,107,.14)', color: '#7BE39B' }}><Check className="h-3.5 w-3.5" /> صحيح</span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold" style={{ background: 'rgba(240,72,79,.14)', color: '#FF9A9D' }}><X className="h-3.5 w-3.5" /> خطأ</span>
                  )}
                </div>
                <p className="mt-2 text-[15px] leading-[1.8]" style={{ color: '#FFFFFF' }}>{r.prompt}</p>
                <div className="mt-3 space-y-1.5 text-[12.5px] leading-7">
                  {r.kind === 'mcq' ? (
                    <>
                      <p className="text-graphite">إجابتك: <span className="text-ivory/80 dark:text-ivory/85">{r.chosen_label ?? 'لم تُجب'}</span></p>
                      {r.correct_label ? <p className="text-graphite">الصحيحة: <span className="text-emerald">{r.correct_label}</span></p> : null}
                    </>
                  ) : null}
                  {r.kind === 'true_false' ? (
                    <>
                      <p className="text-graphite">إجابتك: <span className="text-ivory/80 dark:text-ivory/85">{r.bool_answer === null ? 'لم تُجب' : r.bool_answer ? 'صح' : 'خطأ'}</span></p>
                      {r.correct_label ? <p className="text-graphite">الصحيحة: <span className="text-emerald">{r.correct_label === 'true' ? 'صح' : r.correct_label === 'false' ? 'خطأ' : r.correct_label}</span></p> : null}
                    </>
                  ) : null}
                  {(r.kind === 'essay' || r.kind === 'qa') ? (
                    <>
                      <p className="text-graphite">إجابتك:</p>
                      <p className="whitespace-pre-wrap rounded-[var(--r-tile)] p-3" style={{ background: 'rgba(255,255,255,.04)', color: 'rgba(255,255,255,.85)' }}>{r.essay_text || 'لم تُجب'}</p>
                      {r.model_answer ? (
                        <div className="mt-2">
                          <p className="text-graphite">الإجابة النموذجية:</p>
                          <p className="whitespace-pre-wrap rounded-[var(--r-tile)] p-3" style={{ background: 'rgba(63,209,107,.08)', border: '1px solid rgba(63,209,107,.22)', color: 'rgba(255,255,255,.85)' }}>{r.model_answer}</p>
                        </div>
                      ) : null}
                      {awarded !== null ? <p className="num text-[11.5px] text-muted">الدرجة: {awarded} من {points}</p> : null}
                    </>
                  ) : null}
                  {r.explanation ? <p className="mt-2 rounded-[var(--r-tile)] p-3 text-[12px] leading-[1.7]" style={{ background: 'rgba(255,255,255,.04)', color: 'rgba(255,255,255,.6)' }}>{r.explanation}</p> : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {canSeeAnswers && pageCount > 1 ? (
        <nav className="mt-6 flex items-center justify-between gap-3 rounded-[22px] border border-tint/10 px-4 py-3">
          {current > 1 ? (
            <Link
              href={`/exams/${examId}/result/${attemptId}?page=${current - 1}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-tint/15 px-3 py-1.5 text-[12px] text-ivory/80 hover:border-lime"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.8} /> السابق
            </Link>
          ) : (
            <span />
          )}
          <span className="num text-[11.5px] text-muted">
            {offset + 1}–{Math.min(offset + PAGE_SIZE, totalQuestions)} من {totalQuestions}
          </span>
          {current < pageCount ? (
            <Link
              href={`/exams/${examId}/result/${attemptId}?page=${current + 1}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-tint/15 px-3 py-1.5 text-[12px] text-ivory/80 hover:border-lime"
            >
              التالي <ArrowLeft className="h-3.5 w-3.5 rotate-180" strokeWidth={1.8} />
            </Link>
          ) : (
            <span />
          )}
        </nav>
      ) : null}
      </main>
    </div>
  );
}