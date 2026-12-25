import { exec, one } from './db';

/**
 * سلة محذوفات: قبل أي حذف بناخد صورة كاملة من العنصر (الاختبار وأسئلته
 * واختياراته) وبنحفظها، فالحذف بيبقى فوري ومعاه «تراجع» حقيقي.
 */
let ready: Promise<void> | null = null;
export function ensureTrash() {
  if (!ready) {
    ready = (async () => {
      await exec(`create table if not exists commerce.trash (
        id uuid primary key default gen_random_uuid(),
        kind text not null,
        label text,
        payload jsonb not null,
        created_at timestamptz not null default now(),
        restored_at timestamptz
      )`);
    })().catch((err) => {
      ready = null;
      throw err;
    });
  }
  return ready;
}

type ExamPayload = {
  exam: Record<string, unknown>;
  questions: Record<string, unknown>[];
  options: Record<string, unknown>[];
};

export async function snapshotExam(examId: string): Promise<string | null> {
  await ensureTrash();
  const exam = await one<Record<string, unknown>>(`select * from commerce.exams where id = $1`, [examId]);
  if (!exam) return null;
  const questions = await one<{ rows: Record<string, unknown>[] }>(
    `select coalesce(json_agg(q order by q.sort_order), '[]'::json) as rows from commerce.questions q where q.exam_id = $1`,
    [examId],
  ).then((r) => ({ rows: (r?.rows as unknown as Record<string, unknown>[]) ?? [] }));
  const options = await one<{ rows: Record<string, unknown>[] }>(
    `select coalesce(json_agg(o order by o.sort_order), '[]'::json) as rows
       from commerce.question_options o join commerce.questions q on q.id = o.question_id
      where q.exam_id = $1`,
    [examId],
  ).then((r) => ({ rows: (r?.rows as unknown as Record<string, unknown>[]) ?? [] }));

  const payload: ExamPayload = { exam, questions: questions.rows, options: options.rows };
  const row = await one<{ id: string }>(
    `insert into commerce.trash (kind, label, payload) values ('exam', $1, $2::jsonb) returning id`,
    [String(exam.title ?? ''), JSON.stringify(payload)],
  );
  return row?.id ?? null;
}

export async function restoreExam(trashId: string): Promise<boolean> {
  await ensureTrash();
  const row = await one<{ payload: ExamPayload; restored_at: string | null }>(
    `select payload, restored_at::text from commerce.trash where id = $1 and kind = 'exam'`,
    [trashId],
  );
  if (!row || row.restored_at) return false;
  const { exam, questions, options } = row.payload;

  const cols = Object.keys(exam);
  const vals = cols.map((c) => exam[c]);
  const placeholders = cols.map((_, i) => `$${i + 1}`).join(',');
  await exec(
    `insert into commerce.exams (${cols.map((c) => `"${c}"`).join(',')}) values (${placeholders}) on conflict (id) do nothing`,
    vals,
  );
  for (const q of questions ?? []) {
    const qc = Object.keys(q);
    await exec(
      `insert into commerce.questions (${qc.map((c) => `"${c}"`).join(',')}) values (${qc.map((_, i) => `$${i + 1}`).join(',')}) on conflict (id) do nothing`,
      qc.map((c) => q[c]),
    );
  }
  for (const o of options ?? []) {
    const oc = Object.keys(o);
    await exec(
      `insert into commerce.question_options (${oc.map((c) => `"${c}"`).join(',')}) values (${oc.map((_, i) => `$${i + 1}`).join(',')}) on conflict (id) do nothing`,
      oc.map((c) => o[c]),
    );
  }
  await exec(`update commerce.trash set restored_at = now() where id = $1`, [trashId]);
  return true;
}
