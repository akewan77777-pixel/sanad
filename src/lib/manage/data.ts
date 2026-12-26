import { Pool } from 'pg';
import { cookies } from 'next/headers';
import { createHash } from 'node:crypto';

/**
 * سند · الإدارة — its own data layer.
 *
 * Nothing here comes from the KEWEX admin code: its own pool, its own session
 * read, its own queries. The tables are the same because the database is the
 * same shape, but no file is imported from that build.
 */
const g = globalThis as unknown as { __sxpool?: Pool };
const pool =
  g.__sxpool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
    max: 3,
    idleTimeoutMillis: 20_000,
    connectionTimeoutMillis: 12_000,
  });
if (!g.__sxpool) g.__sxpool = pool;

const q = async <T>(sql: string, params: unknown[] = []): Promise<T[]> =>
  (await pool.query(sql, params as never[])).rows as T[];
const one = async <T>(sql: string, params: unknown[] = []): Promise<T | null> =>
  (await q<T>(sql, params))[0] ?? null;
const run = async (sql: string, params: unknown[] = []): Promise<number> =>
  (await pool.query(sql, params as never[])).rowCount ?? 0;

export type Owner = { id: string; name: string };

/** The signed-in owner, read the way the app writes it: a hashed token in a cookie. */
export async function owner(): Promise<Owner | null> {
  const jar = await cookies();
  const token = jar.get('c1_session')?.value;
  if (!token) return null;
  const hash = createHash('sha256').update(token).digest('hex');
  const row = await one<{ id: string; full_name: string; role: string; admin_scope: string | null }>(
    `select u.id, u.full_name, u.role, u.admin_scope
       from commerce.sessions s join commerce.users u on u.id = s.user_id
      where s.token_hash = $1 and s.revoked_at is null and s.expires_at > now()
        and u.is_active and u.role = 'admin'`,
    [hash],
  ).catch(() => null);
  if (!row) return null;
  return { id: row.id, name: row.full_name };
}

export type SubjectRow = { id: string; name: string; note: string | null; is_published: boolean; lectures: number; files: number; exams: number };

export async function listSubjects(): Promise<SubjectRow[]> {
  return q<SubjectRow>(
    `select s.id, s.name_ar as name, s.description as note, s.is_published,
            (select count(*) from commerce.lessons l where l.subject_id = s.id)::int as lectures,
            (select count(*) from commerce.materials m where m.subject_id = s.id)::int as files,
            (select count(*) from commerce.exams e where e.subject_id = s.id)::int as exams
       from commerce.subjects s
      order by s.created_at desc`,
  ).catch(() => []);
}

export async function createSubject(name: string, note: string | null): Promise<string> {
  const slug = name.trim().replace(/\s+/g, '-').slice(0, 60);
  const row = await one<{ id: string }>(
    `insert into commerce.subjects (name_ar, slug, description, is_published)
     values ($1, $2, $3, true) returning id`,
    [name.trim(), slug, note?.trim() || null],
  );
  if (!row) throw new Error('insert failed');
  return row.id;
}

export type StudentRow = { id: string; name: string; handle: string; is_active: boolean; created_at: string };

export async function listStudents(): Promise<StudentRow[]> {
  return q<StudentRow>(
    `select id, full_name as name, coalesce(email, phone, '—') as handle, is_active, created_at::text as created_at
       from commerce.users
      where role = 'student'
      order by created_at desc
      limit 200`,
  ).catch(() => []);
}

export async function setStudentActive(id: string, active: boolean): Promise<number> {
  return run(`update commerce.users set is_active = $2, updated_at = now() where id = $1 and role = 'student'`, [id, active]);
}

export async function deleteStudent(id: string): Promise<number> {
  // the account and everything hanging off it, in one transaction
  const client = await pool.connect();
  try {
    await client.query('begin');
    const attempts = await client.query(`delete from commerce.attempts where user_id = $1`, [id]);
    await client.query(`delete from commerce.sessions where user_id = $1`, [id]);
    await client.query(`delete from commerce.ai_messages where user_id = $1`, [id]).catch(() => null);
    const users = await client.query(`delete from commerce.users where id = $1 and role = 'student'`, [id]);
    await client.query('commit');
    return (users.rowCount ?? 0) + (attempts.rowCount ?? 0);
  } catch (e) {
    await client.query('rollback').catch(() => null);
    throw e;
  } finally {
    client.release();
  }
}

export async function publishAnnouncement(title: string, body: string, published: boolean): Promise<string> {
  // The table has no published flag: a message is live once its publish_at has
  // passed. The rehearsal is therefore a date far enough away that nothing shows
  // it, and the real publish is now().
  const row = await one<{ id: string }>(
    `insert into commerce.announcements (title, body, audience, publish_at)
     values ($1, $2, 'all', case when $3 then now() else now() + interval '100 years' end) returning id`,
    [title.trim(), body.trim(), published],
  );
  if (!row) throw new Error('insert failed');
  return row.id;
}

export type AdminRow = { id: string; name: string; handle: string; is_owner: boolean };

export async function listAdmins(): Promise<AdminRow[]> {
  return q<AdminRow>(
    `select id, full_name as name, coalesce(email, phone, '—') as handle, (admin_scope = 'owner') as is_owner
       from commerce.users
      where role = 'admin' and is_active
      order by (admin_scope = 'owner') desc, created_at asc`,
  ).catch(() => []);
}

export async function getSubject(id: string): Promise<{ id: string; name: string } | null> {
  return one<{ id: string; name: string }>(`select id, name_ar as name from commerce.subjects where id = $1`, [id]).catch(() => null);
}

export async function listLessons(subjectId: string) {
  return q<{ id: string; title: string }>(
    `select id, title from commerce.lessons where subject_id = $1 order by created_at desc`, [subjectId]).catch(() => []);
}
export async function listMaterials(subjectId: string) {
  return q<{ id: string; title: string; file_name: string; byte_size: number }>(
    `select id, title, file_name, byte_size from commerce.materials where subject_id = $1 order by created_at desc`,
    [subjectId]).catch(() => []);
}
export async function listExams(subjectId: string) {
  return q<{ id: string; title: string; published: boolean }>(
    `select id, title, is_published as published from commerce.exams where subject_id = $1 order by created_at desc`, [subjectId]).catch(() => []);
}

/** A lecture, a file or an exam inside a subject. One insert per kind, no magic. */
export async function addItemToSubject(kind: 'lesson' | 'exam', subjectId: string, title: string): Promise<string> {
  // Each table has its own required columns; nothing is left to a default that
  // would make a row the app cannot render.
  const row =
    kind === 'lesson'
      ? await one<{ id: string }>(
          `insert into commerce.lessons (subject_id, title, provider, sort_order, is_published)
           values ($1, $2, 'sanad', 0, true) returning id`,
          [subjectId, title.trim()],
        )
      : await one<{ id: string }>(
          `insert into commerce.exams (subject_id, title, kind, pass_percent, is_published, shuffle_questions)
           values ($1, $2, 'mcq', 50, false, true) returning id`,
          [subjectId, title.trim()],
        );
  if (!row) throw new Error('insert failed');
  return row.id;
}

/** A file lands in the row only after its bytes are in hand: one insert, so a
 *  file row can never exist with no file behind it. The student's own reader
 *  (/api/materials/[id]/file) serves file_data, which is why the bytes live there. */
export async function addFileToSubject(
  subjectId: string,
  f: { name: string; type: string; size: number; bytes: Buffer },
  createdBy: string,
): Promise<string> {
  const row = await one<{ id: string }>(
    `insert into commerce.materials
       (subject_id, title, file_name, mime_type, byte_size, file_data, download_allowed, is_published, created_by)
     values ($1, $2, $3, $4, $5, $6, true, true, $7) returning id`,
    [subjectId, f.name.replace(/\.[^.]+$/, ''), f.name, f.type, f.size, f.bytes, createdBy],
  );
  if (!row) throw new Error('insert failed');
  return row.id;
}

/** Sign-ups per day, from the student rows themselves: fourteen days, oldest
 *  first, zero-filled by generate_series so a gap is a gap and not a missing bar. */
export async function signupsPerDay(days = 14) {
  return q<{ day: string; n: number }>(
    `select to_char(d.day, 'YYYY-MM-DD') as day, count(u.id)::int as n
       from generate_series(current_date - ($1::int - 1), current_date, interval '1 day') as d(day)
       left join commerce.users u
         on u.created_at >= d.day and u.created_at < d.day + interval '1 day' and u.role = 'student'
      group by d.day order by d.day`,
    [days],
  ).catch(() => []);
}
