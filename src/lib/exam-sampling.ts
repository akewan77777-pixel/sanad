import { one, q } from './db';

/**
 * «عدد الأسئلة لكل محاولة» — an exam setting kept in commerce.settings, so no
 * schema change is needed. Empty means the whole bank, exactly as before.
 */
export async function questionsPerAttempt(examId: string): Promise<number | null> {
  const row = await one<{ value: unknown }>(`select value from commerce.settings where key = $1`, [
    `exam.${examId}.questions_per_attempt`,
  ]);
  if (!row) return null;
  const raw = row.value as unknown;
  const n =
    typeof raw === 'number'
      ? raw
      : typeof raw === 'string'
        ? Number(raw)
        : typeof raw === 'object' && raw !== null
          ? Number((raw as { n?: unknown; value?: unknown }).n ?? (raw as { value?: unknown }).value)
          : NaN;
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : null;
}

/**
 * The questions this attempt draws. The order is a hash of the attempt id, so
 * the same attempt always gets the same set without storing the selection.
 */
export async function attemptQuestionIds(attemptId: string, examId: string, limit: number | null): Promise<string[] | null> {
  if (!limit) return null;
  const rows = await q<{ id: string }>(
    `select q.id from commerce.questions q where q.exam_id = $1
      order by md5($2::text || q.id::text), q.sort_order asc, q.created_at asc
      limit $3`,
    [examId, attemptId, limit],
  );
  return rows.map((r) => r.id);
}

/** True when the question belongs to this attempt's drawn set (or the exam draws everything). */
export async function questionInAttempt(attemptId: string, examId: string, questionId: string): Promise<boolean> {
  const limit = await questionsPerAttempt(examId);
  if (!limit) return true;
  const ids = await attemptQuestionIds(attemptId, examId, limit);
  return Boolean(ids?.includes(questionId));
}
