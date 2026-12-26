import { NextRequest } from 'next/server';
import { getSessionUser } from '../../../../lib/session';
import { adminCan } from '../../../../lib/admin-perms';
import { one, pool, q } from '../../../../lib/db';
import { logAudit } from '../../../../lib/audit';
import type { ParsedQuestion } from '../../../../lib/parse-questions';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** One request carries one exam's questions; past this the client must split. */
const MAX_QUESTIONS = 1000;
/** Questions per INSERT statement. Big enough to be fast, small enough to stay under the parameter cap. */
const CHUNK = 50;

type Prepared = {
  kind: 'mcq' | 'true_false' | 'essay' | 'qa';
  prompt: string;
  points: number;
  modelAnswer: string | null;
  explanation: string | null;
  options: { label: string; isCorrect: boolean }[];
};

function prepare(item: ParsedQuestion): Prepared | null {
  const prompt = String(item?.prompt ?? '').trim().slice(0, 4000);
  const kind = item?.kind === 'mcq' || item?.kind === 'true_false' || item?.kind === 'essay' || item?.kind === 'qa' ? item.kind : null;
  if (!prompt || prompt.length < 5 || !kind) return null;
  const points = Number(item.points) || 1;
  const explanation = String(item.explanation ?? '').trim().slice(0, 2000) || null;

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
      explanation,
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
      explanation,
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
    explanation,
    options: [],
  };
}

/**
 * Import writes everything or nothing: one transaction, questions inserted in
 * batches, options attached in a single statement per batch. A timeout or a bad
 * row therefore cannot leave half an exam behind for a retry to duplicate.
 */
export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || user.role !== 'admin') return Response.json({ error: 'unauthorized' }, { status: 401 });
  if (!(await adminCan(user, 'exams'))) return Response.json({ error: 'forbidden' }, { status: 403 });

  const body = (await req.json().catch(() => null)) as { examId?: string; questions?: ParsedQuestion[] } | null;
  const examId = body?.examId;
  const incoming = Array.isArray(body?.questions) ? body!.questions! : [];
  if (!examId || !incoming.length) return Response.json({ error: 'empty' }, { status: 400 });

  if (incoming.length > MAX_QUESTIONS) {
    return Response.json(
      {
        error: 'too_many',
        message: `الحد الأقصى ${MAX_QUESTIONS} سؤال في المرة الواحدة. الملف فيه ${incoming.length} — قسّمه على ملفين وارفعهم واحد ورا التاني.`,
      },
      { status: 400 },
    );
  }

  const exam = await one<{ id: string }>(`select id from commerce.exams where id = $1`, [examId]);
  if (!exam) return Response.json({ error: 'exam_not_found' }, { status: 404 });

  const prepared: Prepared[] = [];
  let skipped = 0;
  for (const item of incoming) {
    const row = prepare(item);
    if (row) prepared.push(row);
    else skipped += 1;
  }
  if (!prepared.length) return Response.json({ inserted: 0, skipped, counts: [] });

  const maxRow = await one<{ max: string | null }>(
    `select max(sort_order)::text as max from commerce.questions where exam_id = $1`,
    [examId],
  );
  let order = Number(maxRow?.max ?? 0) || 0;

  const client = await pool.connect();
  let inserted = 0;
  try {
    await client.query('begin');
    for (let start = 0; start < prepared.length; start += CHUNK) {
      const batch = prepared.slice(start, start + CHUNK);

      const qParams: unknown[] = [];
      const qValues: string[] = [];
      for (const row of batch) {
        order += 1;
        const base = qParams.length;
        qValues.push(`($${base + 1},$${base + 2},$${base + 3},$${base + 4},$${base + 5},$${base + 6},$${base + 7})`);
        qParams.push(examId, row.kind, row.prompt, row.points, order, row.modelAnswer, row.explanation ?? null);
      }
      const qRes = await client.query<{ id: string }>(
        `insert into commerce.questions (exam_id, kind, prompt, points, sort_order, model_answer, explanation)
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
    await client.query('commit');
  } catch {
    await client.query('rollback').catch(() => null);
    client.release();
    return Response.json(
      { error: 'import_failed', message: 'الاستيراد ما اكتملش، ومفيش أي سؤال اتسجل. جرّب تاني.' },
      { status: 500 },
    );
  }
  client.release();

  await logAudit({
    actorId: user.id,
    actorPhone: user.phone,
    action: 'admin.questions_imported',
    entity: 'exam',
    entityId: examId,
    meta: { inserted, skipped },
  });

  const counts = await q<{ kind: string; n: string }>(
    `select kind, count(*)::text as n from commerce.questions where exam_id = $1 group by kind`,
    [examId],
  );

  return Response.json({ inserted, skipped, counts });
}
