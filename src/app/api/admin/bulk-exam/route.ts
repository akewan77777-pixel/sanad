import { NextRequest } from 'next/server';
import { getSessionUser } from '../../../../lib/session';
import { adminCan } from '../../../../lib/admin-perms';
import { one, pool, q } from '../../../../lib/db';
import { logAudit } from '../../../../lib/audit';
import { getExamDefaults } from '../../../../lib/settings';
import type { ParsedQuestion } from '../../../../lib/parse-questions';
import { insertQuestions, prepareQuestion } from '../../../../lib/question-import';

export const dynamic = 'force-dynamic';
export const maxDuration = 120;

const MAX_QUESTIONS = 1000;

/**
 * From Settings: one file, one subject, one new exam. The exam is created
 * unpublished so the admin can look at it before any student sees it, and the
 * questions land in the same transaction: either the whole exam exists or none
 * of it does.
 */
export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || user.role !== 'admin') return Response.json({ error: 'unauthorized' }, { status: 401 });
  if (!(await adminCan(user, 'exams'))) return Response.json({ error: 'forbidden' }, { status: 403 });

  const body = (await req.json().catch(() => null)) as {
    subjectId?: string;
    title?: string;
    year?: string;
    durationMinutes?: number | null;
    attemptsAllowed?: number | null;
    passPercent?: number | null;
    shuffle?: boolean;
    questions?: ParsedQuestion[];
  } | null;

  const subjectId = String(body?.subjectId ?? '');
  const rawTitle = String(body?.title ?? '').trim().slice(0, 160);
  const year = String(body?.year ?? '').trim().slice(0, 40);
  const incoming = Array.isArray(body?.questions) ? body!.questions! : [];

  if (!subjectId) return Response.json({ error: 'no_subject', message: 'اختار المادة الأول.' }, { status: 400 });
  if (!rawTitle) return Response.json({ error: 'no_title', message: 'اكتب عنوان الاختبار.' }, { status: 400 });
  if (!incoming.length) return Response.json({ error: 'empty', message: 'الملف مفيهوش أسئلة.' }, { status: 400 });
  if (incoming.length > MAX_QUESTIONS) {
    return Response.json(
      { error: 'too_many', message: `الحد الأقصى ${MAX_QUESTIONS} سؤال في المرة. الملف فيه ${incoming.length} — قسّمه.` },
      { status: 400 },
    );
  }

  const subject = await one<{ id: string; name_ar: string }>(`select id, name_ar from commerce.subjects where id = $1`, [subjectId]);
  if (!subject) return Response.json({ error: 'no_subject', message: 'المادة مش موجودة.' }, { status: 404 });

  const prepared = [];
  let skipped = 0;
  for (const item of incoming) {
    const row = prepareQuestion(item);
    if (row) prepared.push(row);
    else skipped += 1;
  }
  if (!prepared.length) {
    return Response.json({ error: 'nothing_usable', message: 'مفيش سؤال صالح في الملف. اتأكد إن كل سؤال بيبدأ برقم.' }, { status: 400 });
  }

  const defaults = await getExamDefaults();
  const num = (v: unknown, fallback: number | null) => {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? Math.round(n) : fallback;
  };
  const duration = num(body?.durationMinutes, defaults.duration_minutes);
  const attempts = num(body?.attemptsAllowed, defaults.attempts_allowed);
  const pass = num(body?.passPercent, defaults.pass_percent) ?? 50;
  const title = year ? `${rawTitle} — ${year}` : rawTitle;

  const counts = prepared.reduce<Record<string, number>>((acc, row) => {
    acc[row.kind] = (acc[row.kind] ?? 0) + 1;
    return acc;
  }, {});

  const client = await pool.connect();
  let examId = '';
  try {
    await client.query('begin');
    const exam = await client.query<{ id: string }>(
      `insert into commerce.exams (subject_id, title, description, kind, duration_minutes, pass_percent, attempts_allowed, is_published, created_by, shuffle_questions)
       values ($1,$2,$3,$4,$5,$6,$7,false,$8,$9) returning id`,
      [
        subjectId,
        title,
        `مستورد من ملف — ${prepared.length} سؤال`,
        counts.essay && counts.mcq ? 'mixed' : counts.essay ? 'essay' : counts.true_false && !counts.mcq ? 'true_false' : 'mcq',
        duration,
        pass,
        attempts,
        user.id,
        body?.shuffle === true || defaults.shuffle_questions,
      ],
    );
    examId = exam.rows[0].id;
    await insertQuestions(client, examId, prepared);
    await client.query('commit');
  } catch {
    await client.query('rollback').catch(() => null);
    client.release();
    return Response.json({ error: 'failed', message: 'الاستيراد ما كملش ومفيش أي حاجة اتسجلت. جرّب تاني.' }, { status: 500 });
  }
  client.release();

  await logAudit({
    actorId: user.id,
    actorPhone: user.phone,
    action: 'admin.exam_bulk_created',
    entity: 'exam',
    entityId: examId,
    meta: { title, inserted: prepared.length, skipped, subject: subject.name_ar },
  }).catch(() => null);

  const saved = await q<{ kind: string; n: string }>(`select kind, count(*)::text as n from commerce.questions where exam_id = $1 group by kind`, [examId]);

  return Response.json({ ok: true, examId, inserted: prepared.length, skipped, counts: saved });
}
