'use server';

import { revalidatePath } from 'next/cache';
import { exec, one } from '../../../lib/db';
import { requirePerm } from '../../../lib/session';
import { logAudit } from '../../../lib/audit';

/** اعتماد درجة سؤال مقالي — بضغطة واحدة، أو بتعديل، مع تعليق للطالب. */
export async function saveGrade(input: { answerId: string; points: number; note?: string; aiScore?: number | null }) {
  const user = await requirePerm('attempts');
  const answerId = String(input.answerId ?? '');
  if (!/^[0-9a-f-]{36}$/i.test(answerId)) return { ok: false, error: 'إجابة غير معروفة.' };

  const row = await one<{ max_points: string; attempt_id: string; student: string }>(
    `select q.points::text as max_points, a.attempt_id, u.full_name as student
       from commerce.answers a
       join commerce.questions q on q.id = a.question_id
       join commerce.attempts t on t.id = a.attempt_id
       join commerce.users u on u.id = t.user_id
      where a.id = $1`,
    [answerId],
  );
  if (!row) return { ok: false, error: 'الإجابة مش موجودة.' };

  const max = Number(row.max_points);
  const points = Math.max(0, Math.min(max, Math.round(Number(input.points) * 2) / 2));
  if (!Number.isFinite(points)) return { ok: false, error: 'درجة غير صحيحة.' };

  await exec(
    `update commerce.answers set points_awarded = $2, grader_note = $3, graded_at = now(), graded_by = $4 where id = $1`,
    [answerId, points, (input.note ?? '').slice(0, 2000) || null, user.id],
  );
  await logAudit({
    actorId: user.id,
    actorPhone: user.phone,
    action: 'answer.graded',
    entity: 'answer',
    entityId: answerId,
    meta: { points, max, student: row.student, ai: input.aiScore ?? null },
  });
  revalidatePath('/admin/grading');
  revalidatePath('/admin/attempts');
  return { ok: true, points };
}
