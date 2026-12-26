'use server';

import { BRAND, brandHost } from './brand';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { exec, one, q } from './db';
import { getSessionUser, requirePerm } from './session';
import { hashPassword, normalizePhone, passwordProblem } from './auth';
import { closeReports } from './question-reports';
import { logAudit } from './audit';
import { slugify } from './utils';
import { publishNotice, notifyOwnerEvent } from './notify';
import { getExamDefaults } from './settings';
import { getAdminPerms } from './admin-perms';
import { restoreExam, snapshotExam } from './admin-trash';
import { notifySubjectStudents } from './telegram-link';
import { queueCredentials } from './telegram-deliver';

/** Owner-only: everything that is not just adding content. */
async function admin() {
  const user = await getSessionUser();
  if (!user || user.role !== 'admin') redirect('/');
  if (user.admin_scope !== 'owner') redirect('/admin');
  return user;
}

/** A limited admin may add videos, files and exams — but only in the areas he was given. */
async function contentAdmin(area?: 'materials' | 'exams') {
  const user = await getSessionUser();
  if (!user || user.role !== 'admin') redirect('/');
  if (area) {
    const perms = await getAdminPerms(user.id, user.admin_scope);
    if (!perms[area]) redirect('/admin');
  }
  return user;
}

/** Students screens: the owner, or a limited admin given the students permission. */
async function studentsAdmin() {
  const user = await getSessionUser();
  if (!user || user.role !== 'admin') redirect('/');
  if (user.admin_scope === 'owner') return user;
  const perms = await getAdminPerms(user.id, user.admin_scope);
  if (!perms.students) redirect('/admin');
  return user;
}

function str(fd: FormData, key: string, max = 500) {
  return String(fd.get(key) ?? '').trim().slice(0, max);
}

function num(fd: FormData, key: string): number | null {
  const raw = String(fd.get(key) ?? '').trim();
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

/* ---------------- subjects ---------------- */

export async function createSubject(fd: FormData) {
  const user = await admin();
  const nameAr = str(fd, 'nameAr', 120);
  if (!nameAr) return;
  const nameEn = str(fd, 'nameEn', 120) || null;
  const accent = str(fd, 'accent', 20) || '#173D35';
  const icon = str(fd, 'icon', 40) || 'book';
  const description = str(fd, 'description', 400) || null;
  const intro = str(fd, 'intro', 2000) || null;
  const sortOrder = num(fd, 'sortOrder') ?? 0;
  let slug = slugify(nameEn || nameAr);
  const clash = await one<{ n: string }>(`select count(*)::text as n from commerce.subjects where slug = $1`, [slug]);
  if (Number(clash?.n ?? 0) > 0) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
  const row = await one<{ id: string }>(
    `insert into commerce.subjects (name_ar, name_en, slug, accent, icon, description, intro, sort_order)
     values ($1,$2,$3,$4,$5,$6,$7,$8) returning id`,
    [nameAr, nameEn, slug, accent, icon, description, intro, sortOrder],
  );
  await logAudit({ actorId: user.id, actorPhone: user.phone, action: 'admin.subject_created', entity: 'subject', entityId: row?.id, meta: { nameAr } });
  revalidatePath('/admin/subjects');
  revalidatePath('/subjects');
  redirect(`/admin/subjects/${row?.id}`);
}

export async function updateSubject(fd: FormData) {
  const user = await admin();
  const id = str(fd, 'id');
  if (!id) return;
  await exec(
    `update commerce.subjects set name_ar=$2, name_en=$3, accent=$4, icon=$5, description=$6, intro=$7,
       sort_order=$8, is_published=$9, updated_at=now() where id=$1`,
    [
      id,
      str(fd, 'nameAr', 120),
      str(fd, 'nameEn', 120) || null,
      str(fd, 'accent', 20) || '#173D35',
      str(fd, 'icon', 40) || 'book',
      str(fd, 'description', 400) || null,
      str(fd, 'intro', 2000) || null,
      num(fd, 'sortOrder') ?? 0,
      fd.get('isPublished') === 'on',
    ],
  );
  await logAudit({ actorId: user.id, actorPhone: user.phone, action: 'admin.subject_updated', entity: 'subject', entityId: id });
  revalidatePath(`/admin/subjects/${id}`);
  revalidatePath('/subjects');
}

export async function toggleSubjectPublish(fd: FormData) {
  const user = await contentAdmin('materials');
  const id = str(fd, 'id');
  if (!id) return;
  const row = await one<{ is_published: boolean; name_ar: string }>(
    `update commerce.subjects set is_published = not is_published where id = $1 returning is_published, name_ar`,
    [id],
  );
  if (row) {
    await logAudit({
      actorId: user.id,
      actorPhone: user.phone,
      action: row.is_published ? 'admin.subject_published' : 'admin.subject_hidden',
      entity: 'subject',
      entityId: id,
      meta: { name: row.name_ar },
    });
  }
  revalidatePath('/admin/subjects');
  revalidatePath('/subjects');
}

export async function deleteSubject(fd: FormData) {
  const user = await admin();
  const id = str(fd, 'id');
  if (!id) return;
  await exec(`delete from commerce.subjects where id = $1`, [id]);
  await logAudit({ actorId: user.id, actorPhone: user.phone, action: 'admin.subject_deleted', entity: 'subject', entityId: id });
  revalidatePath('/admin/subjects');
  revalidatePath('/subjects');
  redirect('/admin/subjects');
}

/* ---------------- units & lessons ---------------- */

export async function createUnit(fd: FormData) {
  const user = await admin();
  const subjectId = str(fd, 'subjectId');
  const title = str(fd, 'title', 160).replace(/\s+/g, ' ');
  const back = `/admin/subjects/${subjectId}`;
  if (!subjectId || !title) redirect(`${back}?error=unittitle`);

  const dup = await one<{ id: string }>(
    `select id from commerce.units where subject_id = $1 and lower(btrim(title)) = lower($2) limit 1`,
    [subjectId, title],
  );
  if (dup) redirect(`${back}?error=dupunit`);

  const next = await one<{ n: string }>(`select coalesce(max(sort_order),0)::text as n from commerce.units where subject_id = $1`, [subjectId]);
  const order = num(fd, 'sortOrder') ?? Number(next?.n ?? 0) + 1;
  await exec(`insert into commerce.units (subject_id, title, sort_order) values ($1,$2,$3)`, [subjectId, title, order]);
  await logAudit({ actorId: user.id, actorPhone: user.phone, action: 'admin.unit_created', entity: 'unit', entityId: subjectId, meta: { title, order } });
  revalidatePath(back);
}

export async function updateUnit(fd: FormData) {
  const user = await admin();
  const id = str(fd, 'id');
  const subjectId = str(fd, 'subjectId');
  const title = str(fd, 'title', 160).replace(/\s+/g, ' ');
  const back = `/admin/subjects/${subjectId}`;
  if (!id || !subjectId) redirect(back);
  if (!title) redirect(`${back}?error=unittitle`);

  const dup = await one<{ id: string }>(
    `select id from commerce.units where subject_id = $1 and lower(btrim(title)) = lower($2) and id <> $3 limit 1`,
    [subjectId, title, id],
  );
  if (dup) redirect(`${back}?error=dupunit`);

  const before = await one<{ title: string; sort_order: number }>(`select title, sort_order from commerce.units where id = $1`, [id]);
  if (!before) redirect(`${back}?error=unitmissing`);
  await exec(`update commerce.units set title = $2, sort_order = coalesce($3, sort_order) where id = $1`, [
    id,
    title,
    num(fd, 'sortOrder'),
  ]);
  await logAudit({
    actorId: user.id,
    actorPhone: user.phone,
    action: 'admin.unit_updated',
    entity: 'unit',
    entityId: id,
    meta: { previousTitle: before.title, title },
  });
  revalidatePath(back);
}

/** Move a unit one position up or down, swapping sort_order with its neighbour. */
export async function moveUnit(fd: FormData) {
  const user = await admin();
  const id = str(fd, 'id');
  const subjectId = str(fd, 'subjectId');
  const dir = str(fd, 'dir') === 'up' ? 'up' : 'down';
  const back = `/admin/subjects/${subjectId}`;
  if (!id || !subjectId) redirect(back);

  const units = await q<{ id: string; sort_order: number }>(
    `select id, sort_order from commerce.units where subject_id = $1 order by sort_order asc, created_at asc`,
    [subjectId],
  );
  const i = units.findIndex((u) => u.id === id);
  if (i === -1) redirect(`${back}?error=unitmissing`);
  const j = dir === 'up' ? i - 1 : i + 1;
  if (j < 0 || j >= units.length) redirect(back);

  // Rewrite the whole order so duplicates or gaps in sort_order cannot survive a move.
  const order = units.map((u) => u.id);
  [order[i], order[j]] = [order[j], order[i]];
  for (let k = 0; k < order.length; k++) {
    await exec(`update commerce.units set sort_order = $2 where id = $1`, [order[k], k + 1]);
  }
  await logAudit({ actorId: user.id, actorPhone: user.phone, action: 'admin.unit_reordered', entity: 'unit', entityId: id, meta: { dir } });
  revalidatePath(back);
}

export async function deleteUnit(fd: FormData) {
  const user = await admin();
  const id = str(fd, 'id');
  const subjectId = str(fd, 'subjectId');
  const back = `/admin/subjects/${subjectId}`;
  if (!id || !subjectId) redirect(back);

  const unit = await one<{ title: string }>(`select title from commerce.units where id = $1`, [id]);
  if (!unit) redirect(`${back}?error=unitmissing`);

  const attached = await one<{ lessons: string; materials: string }>(
    `select (select count(*) from commerce.lessons where unit_id = $1)::text as lessons,
            (select count(*) from commerce.materials where unit_id = $1)::text as materials`,
    [id],
  );
  const lessons = Number(attached?.lessons ?? 0);
  const materials = Number(attached?.materials ?? 0);

  // A unit that still holds content is never removed silently: the admin has to confirm first.
  if ((lessons > 0 || materials > 0) && String(fd.get('confirm') ?? '') !== 'true') {
    redirect(`${back}?error=unitnotempty`);
  }

  // Content is kept: the foreign keys set unit_id to null, so lectures and PDFs survive as "بدون وحدة".
  await exec(`delete from commerce.units where id = $1`, [id]);
  // Close the gap left in the ordering so positions stay 1..n.
  await exec(
    `with ordered as (select id, row_number() over (order by sort_order asc, created_at asc) as pos
                        from commerce.units where subject_id = $1)
     update commerce.units u set sort_order = o.pos from ordered o where o.id = u.id and u.sort_order <> o.pos`,
    [subjectId],
  );
  await logAudit({
    actorId: user.id,
    actorPhone: user.phone,
    action: 'admin.unit_deleted',
    entity: 'unit',
    entityId: id,
    meta: { title: unit.title, detachedLessons: lessons, detachedMaterials: materials },
  });
  revalidatePath(back);
}

export async function createLesson(fd: FormData) {
  const user = await contentAdmin('materials');
  const subjectId = str(fd, 'subjectId');
  const title = str(fd, 'title', 200);
  if (!subjectId || !title) return;
  const unitId = str(fd, 'unitId') || null;
  const videoUrl = str(fd, 'videoUrl', 500) || null;
  const provider = videoUrl && /youtu/.test(videoUrl) ? 'youtube' : videoUrl && /vimeo/.test(videoUrl) ? 'vimeo' : videoUrl ? 'file' : 'none';
  await exec(
    `insert into commerce.lessons (subject_id, unit_id, title, description, video_url, provider, duration_seconds, sort_order, is_published)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [
      subjectId,
      unitId,
      title,
      str(fd, 'description', 1000) || null,
      videoUrl,
      provider,
      num(fd, 'durationSeconds'),
      num(fd, 'sortOrder') ?? 0,
      fd.get('isPublished') === 'on',
    ],
  );
  await logAudit({ actorId: user.id, actorPhone: user.phone, action: 'admin.lesson_created', entity: 'subject', entityId: subjectId, meta: { title } });
  revalidatePath(`/admin/subjects/${subjectId}`);
  revalidatePath('/videos');
}

export async function deleteLesson(fd: FormData) {
  const user = await admin();
  const id = str(fd, 'id');
  const subjectId = str(fd, 'subjectId');
  if (!id) return;
  await exec(`delete from commerce.lessons where id = $1`, [id]);
  await logAudit({ actorId: user.id, actorPhone: user.phone, action: 'admin.lesson_deleted', entity: 'lesson', entityId: id });
  revalidatePath(`/admin/subjects/${subjectId}`);
  revalidatePath('/videos');
}

/* ---------------- materials ---------------- */

export async function uploadMaterial(fd: FormData) {
  const user = await contentAdmin('materials');
  const subjectId = str(fd, 'subjectId');
  const title = str(fd, 'title', 200);
  const file = fd.get('file');
  if (!subjectId || !title || !(file instanceof File) || file.size === 0) return;

  const MAX = 4 * 1024 * 1024;
  if (file.size > MAX) {
    redirect(`/admin/subjects/${subjectId}?error=size`);
  }
  const buf = Buffer.from(await file.arrayBuffer());
  // Real type check on the bytes, not the extension the browser sent.
  if (buf.subarray(0, 5).toString('latin1') !== '%PDF-') {
    redirect(`/admin/subjects/${subjectId}?error=type`);
  }
  // A file that starts like a PDF but never ends like one is truncated or corrupted.
  if (buf.subarray(Math.max(0, buf.length - 2048)).toString('latin1').indexOf('%%EOF') === -1) {
    redirect(`/admin/subjects/${subjectId}?error=corrupt`);
  }
  const pages = num(fd, 'pageCount');
  if (pages !== null && (pages < 1 || pages > 5000)) {
    redirect(`/admin/subjects/${subjectId}?error=pages`);
  }

  await exec(
    `insert into commerce.materials (subject_id, unit_id, title, description, file_name, mime_type, byte_size, file_data, page_count, download_allowed, is_published, created_by)
     values ($1,$2,$3,$4,$5,'application/pdf',$6,$7,$8,$9,$10,$11)`,
    [
      subjectId,
      str(fd, 'unitId') || null,
      title,
      str(fd, 'description', 600) || null,
      file.name.slice(0, 200),
      buf.length,
      buf,
      pages,
      fd.get('downloadAllowed') === 'on',
      fd.get('isPublished') === 'on',
      user.id,
    ],
  );
  await logAudit({ actorId: user.id, actorPhone: user.phone, action: 'admin.material_uploaded', entity: 'subject', entityId: subjectId, meta: { title, bytes: buf.length } });
  if (fd.get('isPublished') === 'on') {
    const subject = await one<{ name_ar: string }>(`select name_ar from commerce.subjects where id = $1`, [subjectId]).catch(() => null);
    void notifySubjectStudents(
      subjectId,
      `<b>ملخص جديد</b>\n${title}\n${subject?.name_ar ?? ''}\nافتحه من المكتبة في ${BRAND.name}.`,
    ).catch(() => 0);
    await publishNotice({
      title: `ملخص جديد: ${title}`,
      body: `${subject?.name_ar ?? ''} · متاح في المكتبة الآن.`.trim(),
      url: '/library',
      ownerLines: [
        '📄 <b>ملخص جديد اتنشر</b>',
        `الملف: ${title}`,
        `المادة: ${subject?.name_ar ?? '—'}`,
        `الحجم: ${(buf.length / (1024 * 1024)).toFixed(1)} ميجا${pages ? ` · ${pages} صفحة` : ''}`,
      ],
    }).catch(() => null);
  }
  revalidatePath(`/admin/subjects/${subjectId}`);
  revalidatePath('/library');
}

export async function updateMaterial(fd: FormData) {
  const user = await admin();
  const id = str(fd, 'id');
  const subjectId = str(fd, 'subjectId');
  const back = `/admin/subjects/${subjectId}`;
  if (!id || !subjectId) redirect(back);

  const before = await one<{ title: string; is_published: boolean; download_allowed: boolean }>(
    `select title, is_published, download_allowed from commerce.materials where id = $1`,
    [id],
  );
  if (!before) redirect(`${back}?error=materialmissing`);

  const title = str(fd, 'title', 200);
  if (!title) redirect(`${back}?error=materialtitle`);
  const pages = num(fd, 'pageCount');
  if (pages !== null && (pages < 1 || pages > 5000)) redirect(`${back}?error=pages`);

  await exec(
    `update commerce.materials
        set title = $2, description = nullif($3, ''), unit_id = $4, page_count = $5,
            download_allowed = $6, is_published = $7
      where id = $1`,
    [
      id,
      title,
      str(fd, 'description', 600),
      str(fd, 'unitId') || null,
      pages,
      fd.get('downloadAllowed') === 'on',
      fd.get('isPublished') === 'on',
    ],
  );
  await logAudit({
    actorId: user.id,
    actorPhone: user.phone,
    action: 'admin.material_updated',
    entity: 'material',
    entityId: id,
    meta: { title, wasPublished: before.is_published, isPublished: fd.get('isPublished') === 'on' },
  });
  const nowPublished = fd.get('isPublished') === 'on';
  if (nowPublished && (!before.is_published || before.title !== title)) {
    const subject = await one<{ name_ar: string }>(`select name_ar from commerce.subjects where id = $1`, [subjectId]).catch(() => null);
    await publishNotice({
      title: before.is_published ? `ملخص اتحدّث: ${title}` : `ملخص جديد: ${title}`,
      body: `${subject?.name_ar ?? ''} · افتحه من المكتبة.`.trim(),
      url: '/library',
      ownerLines: [
        before.is_published ? '✏️ <b>ملخص اتحدّث</b>' : '📄 <b>ملخص اتنشر</b>',
        `الملف: ${title}`,
        `المادة: ${subject?.name_ar ?? '—'}`,
        before.is_published ? `الاسم قبل كده: ${before.title}` : 'أول مرة ينزل',
      ],
    }).catch(() => null);
  }
  revalidatePath(back);
  revalidatePath('/library');
}

export async function deleteMaterial(fd: FormData) {
  const user = await admin();
  const id = str(fd, 'id');
  const subjectId = str(fd, 'subjectId');
  if (!id) return;
  await exec(`delete from commerce.materials where id = $1`, [id]);
  await logAudit({ actorId: user.id, actorPhone: user.phone, action: 'admin.material_deleted', entity: 'material', entityId: id });
  revalidatePath(`/admin/subjects/${subjectId}`);
  revalidatePath('/library');
}

/* ---------------- exams & questions ---------------- */

export async function duplicateExam(fd: FormData) {
  const user = await admin();
  const id = str(fd, 'id');
  const subjectId = str(fd, 'subjectId');
  const back = `/admin/subjects/${subjectId}`;
  if (!id || !subjectId) redirect(back);

  const src = await one<{ title: string }>(`select title from commerce.exams where id = $1`, [id]);
  if (!src) redirect(`${back}?error=exammissing`);

  // The copy always starts unpublished and without attempts, so nothing reaches students by accident.
  const copy = await one<{ id: string }>(
    `insert into commerce.exams (subject_id, title, description, kind, duration_minutes, pass_percent, attempts_allowed, publish_at, answers_visible_at, is_published, created_by)
     select subject_id, left(title || ' (نسخة)', 200), description, kind, duration_minutes, pass_percent, attempts_allowed, publish_at, answers_visible_at, false, $2
       from commerce.exams where id = $1
     returning id`,
    [id, user.id],
  );
  if (!copy) redirect(`${back}?error=exammissing`);

  const questions = await q<{ id: string }>(`select id from commerce.questions where exam_id = $1 order by sort_order asc`, [id]);
  for (const qq of questions) {
    const nq = await one<{ id: string }>(
      `insert into commerce.questions (exam_id, kind, prompt, explanation, model_answer, points, sort_order)
       select $2, kind, prompt, explanation, model_answer, points, sort_order from commerce.questions where id = $1
       returning id`,
      [qq.id, copy.id],
    );
    if (!nq) continue;
    await exec(
      `insert into commerce.question_options (question_id, label, is_correct, sort_order)
       select $2, label, is_correct, sort_order from commerce.question_options where question_id = $1`,
      [qq.id, nq.id],
    );
  }

  await logAudit({
    actorId: user.id,
    actorPhone: user.phone,
    action: 'admin.exam_duplicated',
    entity: 'exam',
    entityId: copy.id,
    meta: { source: id, title: src.title, questions: questions.length },
  });
  revalidatePath(back);
  revalidatePath('/admin/exams');
  redirect(`/admin/exams/${copy.id}`);
}

export async function createExam(fd: FormData) {
  const user = await contentAdmin('exams');
  const subjectId = str(fd, 'subjectId');
  const title = str(fd, 'title', 200);
  if (!subjectId || !title) return;
  // anything left blank comes from the defaults an admin set in Settings
  const defaults = await getExamDefaults();
  const row = await one<{ id: string }>(
    `insert into commerce.exams (subject_id, title, description, kind, duration_minutes, pass_percent, attempts_allowed, publish_at, answers_visible_at, is_published, created_by, shuffle_questions)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) returning id`,
    [
      subjectId,
      title,
      str(fd, 'description', 1000) || null,
      str(fd, 'kind', 20) || defaults.kind,
      num(fd, 'durationMinutes') ?? defaults.duration_minutes,
      num(fd, 'passPercent') ?? defaults.pass_percent,
      num(fd, 'attemptsAllowed') ?? defaults.attempts_allowed,
      str(fd, 'publishAt') || null,
      str(fd, 'answersVisibleAt') || null,
      fd.get('isPublished') === 'on',
      user.id,
      fd.get('shuffleQuestions') === null ? defaults.shuffle_questions : fd.get('shuffleQuestions') === 'on',
    ],
  );
  await logAudit({ actorId: user.id, actorPhone: user.phone, action: 'admin.exam_created', entity: 'exam', entityId: row?.id, meta: { title } });
  if (fd.get('isPublished') === 'on') {
    const subject = await one<{ name_ar: string }>(`select name_ar from commerce.subjects where id = $1`, [subjectId]).catch(() => null);
    await publishNotice({
      title: `اختبار جديد: ${title}`,
      body: 'دخل الاختبار من صفحة الاختبارات.',
      url: '/exams',
      ownerLines: ['📝 <b>اختبار جديد اتنشر</b>', `الاختبار: ${title}`, `المادة: ${subject?.name_ar ?? '—'}`],
    }).catch(() => null);
  }
  revalidatePath(`/admin/subjects/${subjectId}`);
  revalidatePath('/admin/exams');
  redirect(`/admin/exams/${row?.id}`);
}

export async function updateExam(fd: FormData) {
  const user = await admin();
  const id = str(fd, 'id');
  if (!id) return;
  const wantsPublished = fd.get('isPublished') === 'on';
  const title = str(fd, 'title', 200);
  const duration = num(fd, 'durationMinutes');
  const passPercent = num(fd, 'passPercent') ?? 50;
  // an exam cannot be published without a title, a sane duration and at least one question
  if (!title || duration === null || duration <= 0 || passPercent < 1 || passPercent > 100) {
    redirect(`/admin/exams/${id}?err=invalid`);
  }
  if (wantsPublished) {
    const count = await one<{ n: string }>(`select count(*)::text as n from commerce.questions where exam_id = $1`, [id]);
    if (Number(count?.n ?? 0) === 0) {
      await exec(`update commerce.exams set is_published = false where id = $1`, [id]);
      revalidatePath(`/admin/exams/${id}`);
      redirect(`/admin/exams/${id}?err=noquestions`);
    }
  }
  await exec(
    `update commerce.exams set title=$2, description=$3, kind=$4, duration_minutes=$5, pass_percent=$6,
       attempts_allowed=$7, publish_at=$8, answers_visible_at=$9, is_published=$10 where id=$1`,
    [
      id,
      title,
      str(fd, 'description', 1000) || null,
      str(fd, 'kind', 20) || 'mcq',
      duration,
      passPercent,
      num(fd, 'attemptsAllowed'),
      str(fd, 'publishAt') || null,
      str(fd, 'answersVisibleAt') || null,
      wantsPublished,
    ],
  );
  // «عدد الأسئلة لكل محاولة»: kept in commerce.settings so the exams table keeps its shape
  const perAttemptRaw = fd.get('questionsPerAttempt');
  if (perAttemptRaw !== null) {
    const n = num(fd, 'questionsPerAttempt');
    const key = `exam.${id}.questions_per_attempt`;
    if (n && n > 0) {
      await exec(
        `insert into commerce.settings (key, value, updated_at) values ($1, $2::jsonb, now())
         on conflict (key) do update set value = excluded.value, updated_at = now()`,
        [key, JSON.stringify(n)],
      );
    } else {
      await exec(`delete from commerce.settings where key = $1`, [key]);
    }
  }

  const wasPublished = await one<{ is_published: boolean; subject_id: string }>(
    `select is_published, subject_id from commerce.exams where id = $1`,
    [id],
  ).catch(() => null);
  await logAudit({ actorId: user.id, actorPhone: user.phone, action: 'admin.exam_updated', entity: 'exam', entityId: id });
  if (wantsPublished && wasPublished && !wasPublished.is_published) {
    const subject = await one<{ name_ar: string }>(`select name_ar from commerce.subjects where id = $1`, [wasPublished.subject_id]).catch(() => null);
    await publishNotice({
      title: `اختبار جديد: ${title}`,
      body: 'دخل الاختبار من صفحة الاختبارات.',
      url: '/exams',
      ownerLines: ['📝 <b>اختبار اتنشر</b>', `الاختبار: ${title}`, `المادة: ${subject?.name_ar ?? '—'}`],
    }).catch(() => null);
  }
  revalidatePath(`/admin/exams/${id}`);
}

export async function toggleExamPublish(fd: FormData) {
  const user = await contentAdmin('exams');
  const id = str(fd, 'id');
  if (!id) return;
  const row = await one<{ is_published: boolean; title: string }>(
    `update commerce.exams set is_published = not is_published where id = $1 returning is_published, title`,
    [id],
  );
  if (row) {
    await logAudit({
      actorId: user.id,
      actorPhone: user.phone,
      action: row.is_published ? 'admin.exam_published' : 'admin.exam_hidden',
      entity: 'exam',
      entityId: id,
      meta: { title: row.title },
    });
  }
  revalidatePath('/admin/exams');
  revalidatePath('/exams');
}

export async function deleteExam(fd: FormData) {
  const user = await admin();
  const id = str(fd, 'id');
  const subjectId = str(fd, 'subjectId');
  const back = subjectId ? `/admin/subjects/${subjectId}` : '/admin/exams';
  if (!id) redirect(back);

  const exam = await one<{ title: string }>(`select title from commerce.exams where id = $1`, [id]);
  if (!exam) redirect(back);

  const used = await one<{ n: string }>(`select count(*)::text as n from commerce.attempts where exam_id = $1`, [id]);
  const attempts = Number(used?.n ?? 0);
  // An exam that students have attempted carries their results: deleting it needs an explicit confirmation.
  if (attempts > 0 && String(fd.get('confirm') ?? '') !== 'true') redirect(`${back}?error=examhasattempts`);

  // questions, options, attempts and answers cascade with the exam; the
  // per-question settings (reports, drawn-count) are ours to clean up
  await exec(`delete from commerce.settings where key like $1 or key = $2`, [`qreport.%`, `exam.${id}.questions_per_attempt`]).catch(() => null);
  await exec(
    `delete from commerce.settings where key like 'qreport.%'
       and not exists (select 1 from commerce.questions q where q.id = (replace(key, 'qreport.', ''))::uuid)`,
  ).catch(() => null);
  await exec(`delete from commerce.exams where id = $1`, [id]);
  await logAudit({
    actorId: user.id,
    actorPhone: user.phone,
    action: 'admin.exam_deleted',
    entity: 'exam',
    entityId: id,
    meta: { title: exam.title, attempts },
  });
  revalidatePath('/admin/exams');
  if (subjectId) revalidatePath(`/admin/subjects/${subjectId}`);
  redirect('/admin/exams');
}

export async function addQuestion(fd: FormData) {
  const user = await contentAdmin('exams');
  const examId = str(fd, 'examId');
  const prompt = str(fd, 'prompt', 4000);
  const kind = str(fd, 'kind', 20) || 'mcq';
  if (!examId || !prompt) return;

  const row = await one<{ id: string }>(
    `insert into commerce.questions (exam_id, kind, prompt, explanation, model_answer, points, sort_order)
     values ($1,$2,$3,$4,$5,$6,$7) returning id`,
    [
      examId,
      kind,
      prompt,
      str(fd, 'explanation', 2000) || null,
      str(fd, 'modelAnswer', 6000) || null,
      num(fd, 'points') ?? 1,
      num(fd, 'sortOrder') ?? 0,
    ],
  );
  const qid = row?.id;
  if (qid && kind === 'mcq') {
    const labels = [1, 2, 3, 4, 5, 6].map((i) => str(fd, `option${i}`, 500)).filter(Boolean);
    const correct = str(fd, 'correctOption');
    let idx = 0;
    for (const label of labels) {
      idx += 1;
      await exec(`insert into commerce.question_options (question_id, label, is_correct, sort_order) values ($1,$2,$3,$4)`, [
        qid,
        label,
        String(idx) === correct,
        idx,
      ]);
    }
  }
  if (qid && kind === 'true_false') {
    const correct = str(fd, 'correctBool') === 'true';
    await exec(`insert into commerce.question_options (question_id, label, is_correct, sort_order) values ($1,'true',$2,1), ($1,'false',$3,2)`, [
      qid,
      correct,
      !correct,
    ]);
  }
  await logAudit({ actorId: user.id, actorPhone: user.phone, action: 'admin.question_added', entity: 'exam', entityId: examId });
  revalidatePath(`/admin/exams/${examId}`);
}

export async function deleteQuestion(fd: FormData) {
  const user = await admin();
  const id = str(fd, 'id');
  const examId = str(fd, 'examId');
  if (!id) return;
  await exec(`delete from commerce.questions where id = $1`, [id]);
  await logAudit({ actorId: user.id, actorPhone: user.phone, action: 'admin.question_deleted', entity: 'question', entityId: id });
  revalidatePath(`/admin/exams/${examId}`);
}

/**
 * Wipes every question in one exam. Owner only, and the form has to carry the
 * exam's own title, so a stray click can never empty an exam.
 */
export async function clearExamQuestions(fd: FormData) {
  const user = await admin();
  const examId = str(fd, 'examId');
  const typed = str(fd, 'confirm', 200).trim();
  if (!examId) return;
  const exam = await one<{ title: string }>(`select title from commerce.exams where id = $1`, [examId]);
  if (!exam || typed !== exam.title.trim()) {
    redirect(`/admin/exams/${examId}?clear=nomatch`);
  }
  const before = await one<{ n: string }>(`select count(*)::text as n from commerce.questions where exam_id = $1`, [examId]);
  await exec(`delete from commerce.questions where exam_id = $1`, [examId]);
  await logAudit({
    actorId: user.id,
    actorPhone: user.phone,
    action: 'admin.exam_questions_cleared',
    entity: 'exam',
    entityId: examId,
    meta: { removed: Number(before?.n ?? 0) },
  });
  revalidatePath(`/admin/exams/${examId}`);
  redirect(`/admin/exams/${examId}?clear=done`);
}

export async function gradeAttempt(fd: FormData) {
  const user = await admin();
  const attemptId = str(fd, 'attemptId');
  const examId = str(fd, 'examId');
  const back = `/admin/exams/${examId}`;
  if (!attemptId) redirect(`${back}?err=invalidgrade`);

  const attempt = await one<{ status: string; score: string | null; submitted_at: string | null }>(
    `select status, score::text as score, submitted_at::text as submitted_at from commerce.attempts where id = $1`,
    [attemptId],
  );
  if (!attempt) redirect(`${back}?err=invalidgrade`);
  if (!attempt.submitted_at) redirect(`${back}?err=attemptnotsubmitted`);

  // Every question that needs a human must be scored before the attempt can be closed.
  const ungraded = await one<{ n: string }>(
    `select count(*)::text as n
       from commerce.answers a join commerce.questions q on q.id = a.question_id
      where a.attempt_id = $1 and a.points_awarded is null`,
    [attemptId],
  );
  if (Number(ungraded?.n ?? 0) > 0) redirect(`${back}?err=ungradedanswers`);

  if (attempt.status === 'graded' && String(fd.get('confirmRegrade') ?? '') !== 'true') {
    redirect(`${back}?err=regradeneeded`);
  }

  const rows = await one<{ score: string | null; max_score: string | null }>(
    `select
       (select coalesce(sum(a.points_awarded),0)::text
          from commerce.answers a join commerce.questions q on q.id = a.question_id
         where a.attempt_id = $1) as score,
       (select coalesce(sum(q.points),0)::text
          from commerce.questions q
         where q.exam_id = (select exam_id from commerce.attempts where id = $1)) as max_score`,
    [attemptId],
  );
  const score = Number(rows?.score ?? 0);
  await exec(
    `update commerce.attempts
        set score = $2::numeric, max_score = coalesce(nullif($3::numeric, 0), max_score), status = 'graded', graded_by = $4, graded_at = now()
      where id = $1`,
    [attemptId, score, Number(rows?.max_score ?? 0), user.id],
  );
  await logAudit({
    actorId: user.id,
    actorPhone: user.phone,
    action: 'admin.attempt_graded',
    entity: 'attempt',
    entityId: attemptId,
    meta: { previousScore: attempt.score, nextScore: score, previousStatus: attempt.status, regrade: attempt.status === 'graded' },
  });
  revalidatePath(back);
}

export async function gradeAnswer(fd: FormData) {
  const user = await admin();
  const answerId = str(fd, 'answerId');
  const examId = str(fd, 'examId');
  const points = num(fd, 'points');
  const back = `/admin/exams/${examId}`;
  if (!answerId || points === null) redirect(`${back}?err=invalidgrade`);

  const row = await one<{ max_points: string; status: string; previous: string | null }>(
    `select q.points::text as max_points, t.status, a.points_awarded::text as previous
       from commerce.answers a
       join commerce.questions q on q.id = a.question_id
       join commerce.attempts t on t.id = a.attempt_id
      where a.id = $1`,
    [answerId],
  );
  if (!row) redirect(`${back}?err=invalidgrade`);

  const max = Number(row.max_points);
  if (!Number.isFinite(points) || points < 0 || points > max) redirect(`${back}?err=pointsoutofrange`);

  // A completed (graded) attempt is an approved result: changing it needs an explicit, logged confirmation.
  if (row.status === 'graded' && String(fd.get('confirmRegrade') ?? '') !== 'true') {
    redirect(`${back}?err=regradeneeded`);
  }

  const note = str(fd, 'graderNote', 2000);
  await exec(
    `update commerce.answers
        set points_awarded = $2::numeric, is_correct = ($2::numeric > 0),
            grader_note = nullif($3, ''), graded_by = $4, graded_at = now(), updated_at = now()
      where id = $1`,
    [answerId, points, note, user.id],
  );
  await logAudit({
    actorId: user.id,
    actorPhone: user.phone,
    action: 'admin.answer_graded',
    entity: 'answer',
    entityId: answerId,
    meta: { previous: row.previous, next: points, max, note: note || null, attemptStatus: row.status, regrade: row.status === 'graded' },
  });
  revalidatePath(back);
}

/* ---------------- students ---------------- */

export async function createStudent(fd: FormData) {
  const user = await studentsAdmin();
  const phone = normalizePhone(str(fd, 'phone', 20));
  const name = str(fd, 'fullName', 120);
  const temp = str(fd, 'tempPassword', 100);
  if (!name) return;
  if (!/^01[0125]\d{8}$/.test(phone)) return;
  const problem = passwordProblem(temp);
  if (problem) return;
  const exists = await one<{ id: string }>(`select id from commerce.users where phone = $1`, [phone]);
  if (exists) return;
  const hash = await hashPassword(temp);
  const code = str(fd, 'studentCode', 40) || null;
  await exec(
    `insert into commerce.users (phone, full_name, role, password_hash, student_code, section, must_change_password)
     values ($1,$2,'student',$3,$4,$5,true)`,
    [phone, name, hash, code, str(fd, 'section', 60) || null],
  );
  await queueCredentials(phone, name, temp).catch(() => null);
  await logAudit({ actorId: user.id, actorPhone: user.phone, action: 'admin.student_created', entity: 'user', meta: { phone } });
  await notifyOwnerEvent('signup', [`<b>${BRAND.name}</b>`, 'طالب جديد', `الاسم: ${name}`, `الرقم: ${phone}`].join('\n'));
  revalidatePath('/admin/students');
}

/** A one-time password an admin can read out loud: letters + digits, no look-alikes. */
function tempPassword(): string {
  const letters = 'abcdefghjkmnpqrstuvwxyz';
  const digits = '23456789';
  const pick = (set: string, n: number) => Array.from({ length: n }, () => set[Math.floor(Math.random() * set.length)]).join('');
  return pick(letters, 2) + pick(digits, 4) + pick(letters, 2);
}

/**
 * Many students in one paste: each line is a name and a phone in any order.
 * Accounts are created with a one-time password, and the batch is kept so the
 * admin can copy the list once and hand it out.
 */
export async function createStudentsBulk(fd: FormData) {
  const user = await studentsAdmin();
  const raw = String(fd.get('list') ?? '');
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 400);
  if (lines.length === 0) redirect('/admin/students?bulk=empty');

  const rows: { name: string; phone: string; password: string | null; status: 'created' | 'exists' | 'bad' }[] = [];
  for (const line of lines) {
    const phoneMatch = line.match(/01[0125]\d{8}/);
    const name = line
      .replace(/01[0125]\d{8}/, ' ')
      .replace(/[,;\t|–،؛\-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/^[.،؛\-\s]+|[.،؛\-\s]+$/g, '')
      .slice(0, 120);
    if (!phoneMatch) {
      rows.push({ name: line.slice(0, 120), phone: '', password: null, status: 'bad' });
      continue;
    }
    const phone = normalizePhone(phoneMatch[0]);
    if (!/^01[0125]\d{8}$/.test(phone)) {
      rows.push({ name, phone: phoneMatch[0], password: null, status: 'bad' });
      continue;
    }
    const exists = await one<{ id: string }>(`select id from commerce.users where phone = $1`, [phone]);
    if (exists) {
      rows.push({ name: name || 'طالب', phone, password: null, status: 'exists' });
      continue;
    }
    const temp = tempPassword();
    const hash = await hashPassword(temp);
    await exec(
      `insert into commerce.users (phone, full_name, role, password_hash, must_change_password)
       values ($1,$2,'student',$3,true)`,
      [phone, name || 'طالب', hash],
    );
    rows.push({ name: name || 'طالب', phone, password: temp, status: 'created' });
    await queueCredentials(phone, name || 'طالب', temp).catch(() => null);
  }

  const batch = await one<{ id: string }>(
    `insert into commerce.student_batches (created_by, rows) values ($1,$2::jsonb) returning id`,
    [user.id, JSON.stringify(rows)],
  );
  const createdCount = rows.filter((r) => r.status === 'created').length;
  if (createdCount > 0) {
    await notifyOwnerEvent('signup', [`<b>${BRAND.name}</b>`, 'طلبة جدد بالجملة', `اتضاف ${createdCount} حساب من ${lines.length} سطر`].join('\n'));
  }
  await logAudit({
    actorId: user.id,
    actorPhone: user.phone,
    action: 'admin.students_bulk_created',
    entity: 'user',
    meta: { lines: lines.length, created: rows.filter((r) => r.status === 'created').length },
  });
  revalidatePath('/admin/students');
  redirect(`/admin/students?batch=${batch?.id ?? ''}`);
}

export async function resetStudentPassword(fd: FormData) {
  const user = await studentsAdmin();
  const id = str(fd, 'id');
  const temp = str(fd, 'tempPassword', 100);
  if (!id) return;
  const problem = passwordProblem(temp);
  if (problem) return;
  const hash = await hashPassword(temp);
  await exec(`update commerce.users set password_hash = $2, must_change_password = true, updated_at = now() where id = $1`, [id, hash]);
  const who = await one<{ phone: string; full_name: string }>(`select phone, full_name from commerce.users where id = $1`, [id]).catch(() => null);
  if (who) await queueCredentials(who.phone, who.full_name, temp).catch(() => null);
  await exec(`update commerce.sessions set revoked_at = now() where user_id = $1 and revoked_at is null`, [id]);
  await logAudit({ actorId: user.id, actorPhone: user.phone, action: 'admin.student_password_reset', entity: 'user', entityId: id });
  revalidatePath('/admin/students');
}

export async function toggleStudentActive(fd: FormData) {
  const user = await studentsAdmin();
  const id = str(fd, 'id');
  if (!id) return;
  await exec(`update commerce.users set is_active = not is_active, updated_at = now() where id = $1 and role = 'student'`, [id]);
  await logAudit({ actorId: user.id, actorPhone: user.phone, action: 'admin.student_toggled', entity: 'user', entityId: id });
  revalidatePath('/admin/students');
}

export async function updateStudent(fd: FormData) {
  const user = await studentsAdmin();
  const id = str(fd, 'id');
  if (!id) return;
  await exec(`update commerce.users set full_name = $2, section = $3, student_code = $4, updated_at = now() where id = $1`, [
    id,
    str(fd, 'fullName', 120),
    str(fd, 'section', 60) || null,
    str(fd, 'studentCode', 40) || null,
  ]);
  await logAudit({ actorId: user.id, actorPhone: user.phone, action: 'admin.student_updated', entity: 'user', entityId: id });
  revalidatePath('/admin/students');
}

/* ---------------- announcements ---------------- */

/** The real image type, read from the bytes; the browser's claim is only a hint. */
function imageKind(buf: Buffer): string | null {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buf.length > 12 && buf.subarray(0, 4).toString('latin1') === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WEBP') return 'image/webp';
  return null;
}

/** The announcement picture comes straight from the admin's device, never a link. */
async function announcementImage(fd: FormData): Promise<{ data: Buffer | null; mime: string | null }> {
  const file = fd.get('image');
  if (!(file instanceof File) || file.size === 0) return { data: null, mime: null };
  const buf = Buffer.from(await file.arrayBuffer());
  if (buf.length === 0 || buf.length > 5 * 1024 * 1024) return { data: null, mime: null };
  const mime = imageKind(buf);
  if (!mime) return { data: null, mime: null };
  return { data: buf, mime };
}

export async function createAnnouncement(fd: FormData) {
  const user = await admin();
  const title = str(fd, 'title', 200);
  const body = str(fd, 'body', 4000);
  if (!title || !body) return;
  const subjectId = str(fd, 'subjectId') || null;
  const image = await announcementImage(fd);
  await exec(
    `insert into commerce.announcements (title, body, image_url, subject_id, audience, publish_at, pinned, created_by, image_data, image_mime)
     values ($1,$2,$3,$4,$5,coalesce($6::timestamptz, now()),$7,$8,$9,$10)`,
    [
      title,
      body,
      str(fd, 'imageUrl', 500) || null,
      subjectId,
      subjectId ? 'subject' : 'all',
      str(fd, 'publishAt') || null,
      fd.get('pinned') === 'on',
      user.id,
      image.data,
      image.mime,
    ],
  );
  await logAudit({ actorId: user.id, actorPhone: user.phone, action: 'admin.announcement_created', entity: 'announcement', meta: { title } });
  await publishNotice({
    title: `إعلان جديد: ${title}`,
    body: body.slice(0, 160),
    url: '/notifications',
    ownerLines: ['📣 <b>إعلان اتنشر</b>', `العنوان: ${title}`, `أول سطر: ${body.slice(0, 90)}`],
  }).catch(() => null);
  revalidatePath('/admin/announcements');
  revalidatePath('/home');
}

export async function updateAnnouncement(fd: FormData) {
  const user = await admin();
  const id = str(fd, 'id');
  const title = str(fd, 'title', 200);
  const body = str(fd, 'body', 4000);
  if (!id || !title || !body) return;
  const subjectId = str(fd, 'subjectId') || null;
  const image = await announcementImage(fd);
  const dropImage = fd.get('dropImage') === 'on';
  await exec(
    `update commerce.announcements
        set title = $2, body = $3, subject_id = $4, audience = $5,
            publish_at = coalesce($6::timestamptz, publish_at), pinned = $7,
            image_data = case when $8 then null else coalesce($9, image_data) end,
            image_mime = case when $8 then null else coalesce($10, image_mime) end
      where id = $1`,
    [id, title, body, subjectId, subjectId ? 'subject' : 'all', str(fd, 'publishAt') || null, fd.get('pinned') === 'on', dropImage, image.data, image.mime],
  );
  await logAudit({ actorId: user.id, actorPhone: user.phone, action: 'admin.announcement_updated', entity: 'announcement', entityId: id, meta: { title } });
  revalidatePath('/admin/announcements');
  revalidatePath('/home');
}

export async function deleteAnnouncement(fd: FormData) {
  const user = await admin();
  const id = str(fd, 'id');
  if (!id) return;
  await exec(`delete from commerce.announcements where id = $1`, [id]);
  await logAudit({ actorId: user.id, actorPhone: user.phone, action: 'admin.announcement_deleted', entity: 'announcement', entityId: id });
  revalidatePath('/admin/announcements');
  revalidatePath('/home');
}

export async function handleResetRequest(fd: FormData) {
  const user = await admin();
  const id = str(fd, 'id');
  if (!id) return;
  await exec(`update commerce.password_resets set status = 'handled', handled_at = now(), handled_by = $2 where id = $1`, [id, user.id]);
  revalidatePath('/admin/students');
}


/** Hard delete: removes the account and everything that hangs off it. */
export async function deleteStudent(fd: FormData) {
  // Was role-only: any limited admin could delete a student by posting the id.
  const admin = await studentsAdmin();
  const id = String(fd.get('id') ?? '');
  const typed = String(fd.get('confirm') ?? '').trim();
  if (!id || !typed) return;

  const row = await one<{ full_name: string; phone: string; role: string }>(
    `select full_name, phone, role from commerce.users where id = $1`,
    [id],
  );
  if (!row || row.role !== 'student') return;
  const expected = row.full_name.trim();
  if (typed !== expected && typed !== 'حذف') return;

  const attempts = await one<{ n: string }>(`select count(*)::text as n from commerce.attempts where user_id = $1`, [id]);
  await exec(`delete from commerce.answers where attempt_id in (select id from commerce.attempts where user_id = $1)`, [id]);
  await exec(`delete from commerce.attempts where user_id = $1`, [id]);
  await exec(`delete from commerce.sessions where user_id = $1`, [id]);
  await exec(`delete from commerce.favorites where user_id = $1`, [id]);
  await exec(`delete from commerce.lesson_progress where user_id = $1`, [id]);
  await exec(`delete from commerce.material_views where user_id = $1`, [id]);
  await exec(`delete from commerce.notifications where user_id = $1`, [id]);
  await exec(`delete from commerce.ai_messages where user_id = $1`, [id]);
  await exec(`delete from commerce.password_resets where phone = $1`, [row.phone]);
  await exec(`delete from commerce.users where id = $1`, [id]);
  await logAudit({
    actorId: admin.id,
    actorPhone: admin.phone,
    action: 'admin.student_deleted',
    entity: 'user',
    entityId: id,
    meta: { name: row.full_name, phone: row.phone, attempts: Number(attempts?.n ?? 0) },
  });
  revalidatePath('/admin/students');
}

/** Change the correct option of one MCQ question; keeps exactly one key per question. */
export async function setAnswerKey(fd: FormData) {
  // كان بيتحقق من الدور بس: أي أدمن محدود كان يقدر يغيّر الإجابة الصحيحة
  const admin = await contentAdmin('exams');
  const questionId = String(fd.get('questionId') ?? '');
  const optionId = String(fd.get('optionId') ?? '');
  if (!questionId || !optionId) return;

  const question = await one<{ exam_id: string }>(`select exam_id from commerce.questions where id = $1`, [questionId]);
  if (!question) return;

  await exec(`update commerce.question_options set is_correct = (id = $2) where question_id = $1`, [questionId, optionId]);
  await logAudit({
    actorId: admin.id,
    actorPhone: admin.phone,
    action: 'admin.answer_key_changed',
    entity: 'question',
    entityId: questionId,
    meta: { examId: question.exam_id, optionId },
  });
  // fixing the key closes the students' reports on that question
  await closeReports(questionId).catch(() => null);
  revalidatePath(`/admin/exams/${question.exam_id}/keys`);
}

/* ---------------- email to students ---------------- */

/**
 * Sends one email to every active student who has an address on file. Batched
 * and capped: the free Brevo plan allows 300 a day, so a send never silently
 * half-works — it stops at the cap and says how many went out.
 */
export async function emailStudents(fd: FormData) {
  const user = await admin();
  const subject = str(fd, 'subject', 160);
  const body = str(fd, 'body', 4000);
  if (!subject || body.length < 10) {
    redirect('/admin/announcements?emailed=0&why=empty');
  }

  const students = await q<{ email: string; full_name: string | null }>(
    `select email, full_name from commerce.users
      where role = 'student' and is_active and email is not null and email <> ''
      order by created_at asc
      limit 300`,
  );

  const { sendEmail } = await import('./email');
  const html = `<div dir="rtl" style="font-family:system-ui,sans-serif;line-height:2;font-size:15px">
    <p style="font-weight:800;font-size:18px">${BRAND.name}</p>
    <p>${subject.replace(/[<>&]/g, '')}</p>
    <div style="white-space:pre-wrap">${body.replace(/[<>&]/g, '')}</div>
    <p style="color:#888;font-size:12px">منصة ${BRAND.name} — ${brandHost}</p>
  </div>`;

  let sent = 0;
  let failed = 0;
  for (const student of students) {
    const result = await sendEmail({ to: student.email, subject, html, text: `${subject}\n\n${body}` });
    if (result.ok) sent += 1;
    else failed += 1;
  }

  await logAudit({
    actorId: user.id,
    actorPhone: user.phone,
    action: 'admin.students_emailed',
    entity: 'users',
    entityId: 'students',
    meta: { subject, sent, failed, targeted: students.length },
  }).catch(() => null);

  redirect(`/admin/announcements?emailed=${sent}&failed=${failed}`);
}

/** حذف اختبار فوري مع تراجع: بناخد صورة كاملة الأول، وبعدين نمسح. */
export async function deleteExamFast(fd: FormData) {
  const user = await admin();
  const id = str(fd, 'id');
  const back = str(fd, 'back') || '/admin/exams';
  if (!id) redirect(back);
  await requirePerm('exams');

  const exam = await one<{ title: string }>(`select title from commerce.exams where id = $1`, [id]);
  if (!exam) redirect(back);

  const trashId = await snapshotExam(id);
  await exec(`delete from commerce.exams where id = $1`, [id]);
  await logAudit({
    actorId: user.id,
    actorPhone: user.phone,
    action: 'admin.exam_deleted',
    entity: 'exam',
    entityId: id,
    meta: { title: exam.title, trash: trashId },
  });
  revalidatePath('/admin/exams');
  revalidatePath('/admin/attempts');
  redirect(`${back}?deleted=${trashId ?? ''}`);
}

/** تراجع: إرجاع الاختبار وأسئلته من السلة. */
export async function undoDeleteExam(fd: FormData) {
  const user = await admin();
  await requirePerm('exams');
  const trashId = str(fd, 'trash');
  const back = str(fd, 'back') || '/admin/exams';
  if (trashId) {
    await restoreExam(trashId);
    await logAudit({
      actorId: user.id,
      actorPhone: user.phone,
      action: 'admin.exam_restored',
      entity: 'exam',
      entityId: trashId,
    });
  }
  revalidatePath('/admin/exams');
  redirect(back);
}

/** نشر/إخفاء/حذف مجموعة اختبارات بضغطة واحدة. */
export async function bulkExams(fd: FormData) {
  const user = await admin();
  await requirePerm('exams');
  const mode = str(fd, 'mode'); // publish | hide | delete
  const ids = String(fd.get('ids') ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => /^[0-9a-f-]{36}$/i.test(s));
  const all = str(fd, 'all') === '1';
  const back = str(fd, 'back') || '/admin/exams';

  if (mode === 'publish' || mode === 'hide') {
    const publish = mode === 'publish';
    if (all) await exec(`update commerce.exams set is_published = $1 where is_published <> $1`, [publish]);
    else if (ids.length) await exec(`update commerce.exams set is_published = $1 where id = any($2::uuid[])`, [publish, ids]);
  } else if (mode === 'delete' && ids.length) {
    for (const id of ids) {
      await snapshotExam(id).catch(() => null);
      await exec(`delete from commerce.exams where id = $1`, [id]).catch(() => null);
    }
  }
  await logAudit({
    actorId: user.id,
    actorPhone: user.phone,
    action: `admin.exams_bulk_${mode}`,
    entity: 'exam',
    entityId: all ? 'all' : `${ids.length}`,
  });
  revalidatePath('/admin/exams');
  revalidatePath('/admin/attempts');
  redirect(back);
}
