import { BRAND, brandHost } from './brand';
import { exec, one, q } from './db';
import { logAudit } from './audit';
import { notifyStudent } from './telegram-link';
import { notifyOwnerEvent } from './notify';
import { questionsPerAttempt, attemptQuestionIds } from './exam-sampling';

export async function startExamAttempt(examId: string, user: { id: string; phone: string | null }) {
  const exam = await one<{ id: string; attempts_allowed: number | null; duration_minutes: number | null }>(
    `select id, attempts_allowed, duration_minutes from commerce.exams
      where id = $1 and is_published and (publish_at is null or publish_at <= now())`,
    [examId],
  );
  if (!exam) return { error: 'exam_not_found' as const };

  // an attempt whose clock ran out is not resumable: reuse only a live one
  const existing = await one<{ id: string }>(
    `select id from commerce.attempts
      where exam_id = $1 and user_id = $2 and status = 'in_progress'
        and ($3::int is null or started_at + ($3::int * interval '1 minute') > now())
      order by started_at desc limit 1`,
    [examId, user.id, exam.duration_minutes],
  );
  if (existing) return { attemptId: existing.id };

  if (exam.attempts_allowed) {
    const used = await one<{ n: string }>(
      `select count(*)::text as n from commerce.attempts where exam_id = $1 and user_id = $2 and status <> 'in_progress'`,
      [examId, user.id],
    );
    if (Number(used?.n ?? 0) >= exam.attempts_allowed) return { error: 'attempts_exhausted' as const };
  }

  const created = await one<{ id: string }>(`insert into commerce.attempts (exam_id, user_id) values ($1,$2) returning id`, [examId, user.id]);
  await logAudit({ actorId: user.id, actorPhone: user.phone, action: 'exam.started', entity: 'exam', entityId: examId });
  return { attemptId: created!.id };
}

export async function gradeAttempt(attemptId: string, user: { id: string; phone: string | null }) {
  const attempt = await one<{ id: string; exam_id: string; status: string; late_minutes: string | null }>(
    `select a.id, a.exam_id, a.status,
            (case when e.duration_minutes is null then null
                  else greatest(0, floor(extract(epoch from (now() - (a.started_at + (e.duration_minutes * interval '1 minute')))) / 60))::text
             end) as late_minutes
       from commerce.attempts a
       join commerce.exams e on e.id = a.exam_id
      where a.id = $1 and a.user_id = $2`,
    [attemptId, user.id],
  );
  if (!attempt) return { error: 'not_found' as const };
  if (attempt.status !== 'in_progress') return { examId: attempt.exam_id, attemptId: attempt.id };

  const perAttempt = await questionsPerAttempt(attempt.exam_id);
  const drawn = await attemptQuestionIds(attempt.id, attempt.exam_id, perAttempt);

  const rows = await q<{
    question_id: string;
    kind: string;
    points: string;
    answer_id: string | null;
    option_id: string | null;
    bool_answer: boolean | null;
    correct_option: string | null;
    correct_label: string | null;
  }>(
    `select q.id as question_id, q.kind, q.points::text as points, a.id as answer_id, a.option_id, a.bool_answer,
            (select o.id from commerce.question_options o where o.question_id = q.id and o.is_correct limit 1)::text as correct_option,
            (select o.label from commerce.question_options o where o.question_id = q.id and o.is_correct limit 1) as correct_label
       from commerce.questions q
       left join commerce.answers a on a.question_id = q.id and a.attempt_id = $1
      where q.exam_id = $2 and ($3::uuid[] is null or q.id = any($3::uuid[]))
      order by q.sort_order asc`,
    [attemptId, attempt.exam_id, drawn],
  );

  let score = 0;
  let maxScore = 0;
  let needsManual = false;

  for (const row of rows) {
    const points = Number(row.points);
    maxScore += points;
    if (row.kind === 'essay') {
      needsManual = true;
      if (row.answer_id) {
        await exec(`update commerce.answers set points_awarded = null, is_correct = null, updated_at = now() where id = $1`, [row.answer_id]);
      }
      continue;
    }
    const correct =
      row.kind === 'mcq'
        ? Boolean(row.option_id && row.correct_option && row.option_id === row.correct_option)
        : row.bool_answer !== null && row.bool_answer === (row.correct_label === 'true');
    const awarded = correct ? points : 0;
    score += awarded;
    if (row.answer_id) {
      await exec(`update commerce.answers set is_correct = $2, points_awarded = $3, updated_at = now() where id = $1`, [row.answer_id, correct, awarded]);
    }
  }

  await exec(`update commerce.attempts set submitted_at = now(), score = $2, max_score = $3, status = $4 where id = $1`, [
    attemptId,
    score,
    maxScore,
    needsManual ? 'submitted' : 'graded',
  ]);
  await logAudit({
    actorId: user.id,
    actorPhone: user.phone,
    action: 'exam.submitted',
    entity: 'attempt',
    entityId: attemptId,
    // a submission that came in after the exam clock ran out is still graded, but it is on the record
    meta: { score, maxScore, lateMinutes: Number(attempt.late_minutes ?? 0) },
  });

  // The owner hears about every finished attempt, unless he switched that off.
  const info = await one<{ student: string; exam: string; subject: string }>(
    `select u.full_name as student, e.title as exam, s.name_ar as subject
       from commerce.attempts a
       join commerce.users u on u.id = a.user_id
       join commerce.exams e on e.id = a.exam_id
       join commerce.subjects s on s.id = e.subject_id
      where a.id = $1`,
    [attemptId],
  ).catch(() => null);
  if (info) {
    const pct = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
    await notifyOwnerEvent(
      'exam_finished',
      [
        `<b>${BRAND.name}</b>`,
        '✅ <b>امتحان اتسلّم</b>',
        `الطالب: ${info.student}`,
        `الاختبار: ${info.exam}`,
        `المادة: ${info.subject}`,
        `الدرجة: ${score} من ${maxScore} (${pct}%)${needsManual ? ' · فيه مقالي مستني تصحيح' : ''}`,
      ].join('\n'),
    );
  }
  // The student hears it from Kewax too: a score they have to go look for is a
  // score they forget.
  if (info) {
    const pct = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
    void notifyStudent(
      user.id,
      [
        '<b>نتيجتك ظهرت</b>',
        info.exam,
        `الدرجة: ${score} من ${maxScore} (${pct}%)`,
        needsManual ? 'المقالي لسه بيتصحح — الدرجة النهائية هتوصلك.' : '',
        `التفاصيل في التطبيق: ${brandHost}/me`,
      ]
        .filter(Boolean)
        .join('\n'),
    ).catch(() => false);
  }

  return { examId: attempt.exam_id, attemptId: attempt.id };
}
