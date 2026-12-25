import { exec, one } from './db';

/**
 * Student reports on a question. There is no new table: each question's reports
 * live in commerce.settings under qreport.<questionId>, so the schema stays as
 * it is and a report can be closed by the admin who fixes the key.
 */
export type QuestionReport = {
  at: string;
  reason: string;
  note: string;
  userId: string;
  name: string;
};

export type ReportBucket = {
  questionId: string;
  reports: QuestionReport[];
  closedAt: string | null;
};

const key = (questionId: string) => `qreport.${questionId}`;

export async function addReport(questionId: string, report: QuestionReport) {
  const row = await one<{ value: unknown }>(`select value from commerce.settings where key = $1`, [key(questionId)]);
  const current = (row?.value ?? {}) as { reports?: QuestionReport[]; closedAt?: string | null };
  const reports = Array.isArray(current.reports) ? current.reports : [];
  reports.push(report);
  await exec(
    `insert into commerce.settings (key, value, updated_at) values ($1, $2::jsonb, now())
     on conflict (key) do update set value = excluded.value, updated_at = now()`,
    [key(questionId), JSON.stringify({ reports: reports.slice(-50), closedAt: null })],
  );
}

export async function getReports(questionIds: string[]): Promise<Map<string, ReportBucket>> {
  const out = new Map<string, ReportBucket>();
  if (questionIds.length === 0) return out;
  const keys = questionIds.map(key);
  const rows = await one<{ key: string; value: unknown }>(
    `select key, value from commerce.settings where key = any($1::text[])`,
    [keys],
  ).then((r) => (r ? [r] : [])).catch(() => []);
  // one() only returns a single row; read them all with a plain query instead
  const all = await import('./db').then((m) =>
    m.q<{ key: string; value: unknown }>(`select key, value from commerce.settings where key = any($1::text[])`, [keys]),
  );
  void rows;
  for (const row of all) {
    const id = row.key.replace('qreport.', '');
    const v = (row.value ?? {}) as { reports?: QuestionReport[]; closedAt?: string | null };
    out.set(id, { questionId: id, reports: Array.isArray(v.reports) ? v.reports : [], closedAt: v.closedAt ?? null });
  }
  return out;
}

export async function closeReports(questionId: string) {
  const row = await one<{ value: unknown }>(`select value from commerce.settings where key = $1`, [key(questionId)]);
  const current = (row?.value ?? {}) as { reports?: QuestionReport[] };
  await exec(
    `insert into commerce.settings (key, value, updated_at) values ($1, $2::jsonb, now())
     on conflict (key) do update set value = excluded.value, updated_at = now()`,
    [key(questionId), JSON.stringify({ reports: current.reports ?? [], closedAt: new Date().toISOString() })],
  );
}
