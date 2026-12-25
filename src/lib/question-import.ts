import type { PoolClient } from 'pg';
import type { ParsedQuestion } from './parse-questions';

export type PreparedQuestion = {
  kind: 'mcq' | 'true_false' | 'essay';
  prompt: string;
  points: number;
  modelAnswer: string | null;
  options: { label: string; isCorrect: boolean }[];
};

/** One parsed question turned into rows we can write, or null when it is not usable. */
export function prepareQuestion(item: ParsedQuestion): PreparedQuestion | null {
  const prompt = String(item?.prompt ?? '').trim().slice(0, 4000);
  const kind = item?.kind === 'mcq' || item?.kind === 'true_false' || item?.kind === 'essay' ? item.kind : null;
  if (!prompt || prompt.length < 5 || !kind) return null;
  const points = Number(item.points) || 1;

  if (kind === 'mcq') {
    const labels = (item.options ?? [])
      .map((o) => String(o ?? '').trim().slice(0, 500))
      .filter(Boolean)
      .slice(0, 6);
    const correctIndex = Number(item.correctIndex);
    if (labels.length < 2 || !Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex >= labels.length) return null;
    return {
      kind,
      prompt,
      points,
      modelAnswer: null,
      options: labels.map((label, i) => ({ label, isCorrect: i === correctIndex })),
    };
  }

  if (kind === 'true_false') {
    if (typeof item.correctBool !== 'boolean') return null;
    return {
      kind,
      prompt,
      points,
      modelAnswer: null,
      options: [
        { label: 'true', isCorrect: item.correctBool },
        { label: 'false', isCorrect: !item.correctBool },
      ],
    };
  }

  return {
    kind,
    prompt,
    points,
    modelAnswer: String(item.modelAnswer ?? '').trim().slice(0, 6000) || null,
    options: [],
  };
}

/** Questions per INSERT: big enough to be quick, small enough to stay under the parameter cap. */
const CHUNK = 50;

/** Writes prepared questions onto an exam inside the caller's transaction. */
export async function insertQuestions(client: PoolClient, examId: string, prepared: PreparedQuestion[]): Promise<number> {
  if (!prepared.length) return 0;
  const maxRow = await client.query<{ max: string | null }>(
    `select max(sort_order)::text as max from commerce.questions where exam_id = $1`,
    [examId],
  );
  let order = Number(maxRow.rows[0]?.max ?? 0) || 0;
  let inserted = 0;

  for (let start = 0; start < prepared.length; start += CHUNK) {
    const batch = prepared.slice(start, start + CHUNK);

    const qParams: unknown[] = [];
    const qValues: string[] = [];
    for (const row of batch) {
      order += 1;
      const base = qParams.length;
      qValues.push(`($${base + 1},$${base + 2},$${base + 3},$${base + 4},$${base + 5},$${base + 6})`);
      qParams.push(examId, row.kind, row.prompt, row.points, order, row.modelAnswer);
    }
    const qRes = await client.query<{ id: string }>(
      `insert into commerce.questions (exam_id, kind, prompt, points, sort_order, model_answer)
       values ${qValues.join(',')} returning id`,
      qParams,
    );
    const ids = qRes.rows.map((r) => r.id);

    const oParams: unknown[] = [];
    const oValues: string[] = [];
    batch.forEach((row, i) => {
      row.options.forEach((opt, idx) => {
        const base = oParams.length;
        oValues.push(`($${base + 1},$${base + 2},$${base + 3},$${base + 4})`);
        oParams.push(ids[i], opt.label, opt.isCorrect, idx + 1);
      });
    });
    if (oValues.length) {
      await client.query(
        `insert into commerce.question_options (question_id, label, is_correct, sort_order) values ${oValues.join(',')}`,
        oParams,
      );
    }
    inserted += batch.length;
  }
  return inserted;
}
