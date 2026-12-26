import { BRAND } from './brand';
import { pool } from './db';

/**
 * A backup is one JSON file with the platform's authored data and its grades.
 * Files (summary PDFs, pictures) live in the database as bytes and stay there:
 * a backup stays small enough to download and mail, and restoring it can never
 * half-write a file.
 */
export const BACKUP_VERSION = 1;

type Spec = {
  table: string;
  columns: string[];
  /** content is restored over what is there; history is only ever filled in */
  mode: 'upsert' | 'fill';
  /** columns that are never overwritten on an existing row */
  keep?: string[];
  order?: string;
};

const SPECS: Spec[] = [
  {
    table: 'subjects',
    columns: ['id', 'name_ar', 'name_en', 'slug', 'accent', 'icon', 'description', 'intro', 'sort_order', 'is_published', 'created_at', 'updated_at'],
    mode: 'upsert',
  },
  { table: 'units', columns: ['id', 'subject_id', 'title', 'sort_order', 'created_at'], mode: 'upsert' },
  {
    table: 'lessons',
    columns: ['id', 'subject_id', 'unit_id', 'title', 'description', 'video_url', 'provider', 'duration_seconds', 'sort_order', 'is_published', 'created_at'],
    mode: 'upsert',
  },
  {
    table: 'users',
    columns: [
      'id', 'phone', 'full_name', 'role', 'password_hash', 'student_code', 'section',
      'is_active', 'must_change_password', 'created_at', 'updated_at', 'last_login_at', 'is_test',
      // an email account has no phone and no password: its address is the only way back in
      'email', 'email_verified_at',
    ],
    mode: 'upsert',
    // a restore must never lock someone out with an old password
    keep: ['password_hash'],
  },
  {
    table: 'exams',
    columns: [
      'id', 'subject_id', 'title', 'description', 'kind', 'duration_minutes', 'pass_percent',
      'attempts_allowed', 'publish_at', 'answers_visible_at', 'is_published', 'created_by', 'created_at', 'shuffle_questions',
    ],
    mode: 'upsert',
  },
  { table: 'questions', columns: ['id', 'exam_id', 'kind', 'prompt', 'explanation', 'model_answer', 'points', 'sort_order', 'created_at'], mode: 'upsert' },
  { table: 'question_options', columns: ['id', 'question_id', 'label', 'is_correct', 'sort_order'], mode: 'upsert' },
  {
    table: 'materials',
    columns: [
      'id', 'subject_id', 'unit_id', 'title', 'description', 'file_name', 'mime_type', 'byte_size',
      'page_count', 'download_allowed', 'is_published', 'created_by', 'created_at',
      // the file itself: a backup without the summaries is not a backup
      'file_data_b64',
    ],
    mode: 'fill',
  },
  {
    table: 'announcements',
    columns: ['id', 'title', 'body', 'image_url', 'subject_id', 'audience', 'publish_at', 'pinned', 'created_by', 'created_at'],
    mode: 'fill',
  },
  {
    table: 'attempts',
    columns: ['id', 'exam_id', 'user_id', 'started_at', 'submitted_at', 'score', 'max_score', 'status', 'graded_by', 'graded_at'],
    mode: 'fill',
  },
  {
    table: 'answers',
    columns: ['id', 'attempt_id', 'question_id', 'option_id', 'bool_answer', 'essay_text', 'is_correct', 'points_awarded', 'updated_at', 'graded_by', 'graded_at', 'grader_note'],
    mode: 'fill',
  },
  { table: 'exam_dates', columns: ['id', 'user_id', 'subject_id', 'title', 'exam_at', 'remind_hours', 'notified_at', 'created_at'], mode: 'fill' },
];

const SETTING_KEYS = ['platform', 'exam_defaults', 'notifications', 'ai'];

export type BackupCounts = Record<string, number>;

export type BackupFile = {
  meta: { app: string; version: number; created_at: string; counts: BackupCounts; note: string };
  data: Record<string, unknown[]> & { settings: { key: string; value: unknown }[] };
};

export async function buildBackup(): Promise<BackupFile> {
  const data: Record<string, unknown[]> = {};
  const counts: BackupCounts = {};
  for (const spec of SPECS) {
    const select = spec.columns.map((c) => (c === 'file_data_b64' ? `encode(file_data, 'base64') as file_data_b64` : c));
    const res = await pool.query(`select ${select.join(', ')} from commerce.${spec.table}`);
    data[spec.table] = res.rows;
    counts[spec.table] = res.rows.length;
  }
  const settings = await pool.query(
    `select key, value from commerce.settings where key = any($1::text[]) order by key`,
    [SETTING_KEYS],
  );
  data.settings = settings.rows;
  counts.settings = settings.rows.length;
  return {
    meta: {
      app: 'KEWEX',
      version: BACKUP_VERSION,
      created_at: new Date().toISOString(),
      counts,
      note: 'المواد والأسئلة والطلبة والدرجات والإعدادات. ملفات الملخصات نفسها مش جوه النسخة.',
    },
    data: data as BackupFile['data'],
  };
}

export type RestoreReport = {
  ok: boolean;
  dryRun: boolean;
  version?: number;
  created_at?: string;
  counts: BackupCounts;
  written: BackupCounts;
  message?: string;
};

function fail(message: string): RestoreReport {
  return { ok: false, dryRun: false, counts: {}, written: {}, message };
}

/** Accepts the parsed file and either checks it or writes it. Never deletes. */
export async function restoreBackup(raw: unknown, opts: { dryRun: boolean }): Promise<RestoreReport> {
  const file = raw as Partial<BackupFile> | null;
  if (!file || typeof file !== 'object' || !file.meta || !file.data) return fail(`الملف مش نسخة احتياطية من ${BRAND.name}.`);
  if (file.meta.app !== 'KEWEX') return fail(`الملف مش نسخة احتياطية من ${BRAND.name}.`);
  if (Number(file.meta.version) !== BACKUP_VERSION) {
    return fail(`نسخة الملف إصدار ${file.meta.version} والمطلوب ${BACKUP_VERSION}.`);
  }

  const counts: BackupCounts = {};
  const written: BackupCounts = {};
  for (const spec of SPECS) {
    const rows = file.data[spec.table];
    if (rows === undefined) return fail(`الملف ناقص جدول ${spec.table}.`);
    if (!Array.isArray(rows)) return fail(`جدول ${spec.table} في الملف مش صالح.`);
    counts[spec.table] = rows.length;
  }
  const settings = Array.isArray(file.data.settings) ? file.data.settings : [];

  if (opts.dryRun) {
    return { ok: true, dryRun: true, version: BACKUP_VERSION, created_at: file.meta.created_at, counts, written };
  }

  const client = await pool.connect();
  try {
    await client.query('begin');
    for (const spec of SPECS) {
      const rows = file.data[spec.table] as Record<string, unknown>[];
      if (!rows.length) {
        written[spec.table] = 0;
        continue;
      }
      const cols = spec.columns;
      const conflict =
        spec.mode === 'fill'
          ? 'on conflict (id) do nothing'
          : `on conflict (id) do update set ${cols
              .filter((c) => c !== 'id' && !(spec.keep ?? []).includes(c))
              .map((c) => `${c} = excluded.${c}`)
              .join(', ')}`;
      // many rows per statement: a restore is thousands of rows and the database
      // is a network hop away, so one statement per row would take minutes
      const perStatement = Math.max(1, Math.floor(1500 / cols.length));
      let done = 0;
      for (let start = 0; start < rows.length; start += perStatement) {
        const batch = rows.slice(start, start + perStatement);
        const params: unknown[] = [];
        const tuples: string[] = [];
        for (const row of batch) {
          const base = params.length;
          tuples.push(`(${cols.map((c, i) => (c === 'file_data_b64' ? `$${base + i + 1}::bytea` : `$${base + i + 1}`)).join(', ')})`);
          for (const c of cols) {
            if (c === 'file_data_b64') {
              const b64 = row[c];
              params.push(typeof b64 === 'string' && b64 ? Buffer.from(b64, 'base64') : null);
            } else {
              params.push(row[c] === undefined ? null : row[c]);
            }
          }
        }
        const res = await client.query(
          `insert into commerce.${spec.table} (${cols.join(', ')}) values ${tuples.join(', ')} ${conflict}`,
          params as never[],
        );
        done += res.rowCount ?? 0;
      }
      written[spec.table] = done;
    }
    for (const row of settings as { key: string; value: unknown }[]) {
      if (!row || typeof row.key !== 'string' || !SETTING_KEYS.includes(row.key)) continue;
      await client.query(
        `insert into commerce.settings (key, value, updated_at) values ($1, $2::jsonb, now())
         on conflict (key) do update set value = excluded.value, updated_at = now()`,
        [row.key, JSON.stringify(row.value)],
      );
      written.settings = (written.settings ?? 0) + 1;
    }
    await client.query('commit');
  } catch (err) {
    await client.query('rollback').catch(() => null);
    client.release();
    const detail = err instanceof Error ? err.message.slice(0, 200) : '';
    return { ok: false, dryRun: false, counts, written: {}, message: `الاسترجاع اتلغى ومفيش أي حاجة اتكتبت. ${detail}` };
  }
  client.release();
  return { ok: true, dryRun: false, version: BACKUP_VERSION, created_at: file.meta.created_at, counts, written };
}
