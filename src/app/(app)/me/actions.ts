'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { exec, one } from '../../../lib/db';
import { requireUser } from '../../../lib/session';

/** The student sets his own exam date; the reminder follows from it. */
export async function addExamDate(fd: FormData) {
  const user = await requireUser();
  const title = String(fd.get('title') ?? '').trim().slice(0, 120);
  const iso = String(fd.get('examAt') ?? '').trim();
  const subjectId = String(fd.get('subjectId') ?? '').trim() || null;
  const remind = Math.max(1, Math.min(168, Number(fd.get('remindHours') ?? 24) || 24));
  const when = new Date(iso);

  if (!title || Number.isNaN(when.getTime())) redirect('/me?exam=bad');
  const diff = when.getTime() - Date.now();
  if (diff < -60 * 60 * 1000 || diff > 1000 * 60 * 60 * 24 * 800) redirect('/me?exam=bad');

  const subject = subjectId
    ? await one<{ id: string }>(`select id from commerce.subjects where id = $1`, [subjectId])
    : null;

  await exec(
    `insert into commerce.exam_dates (user_id, subject_id, title, exam_at, remind_hours)
     values ($1,$2,$3,$4,$5)`,
    [user.id, subject?.id ?? null, title, when.toISOString(), remind],
  );
  revalidatePath('/me');
  redirect('/me?exam=saved');
}

export async function deleteExamDate(fd: FormData) {
  const user = await requireUser();
  const id = String(fd.get('id') ?? '').trim();
  if (!id) return;
  await exec(`delete from commerce.exam_dates where id = $1 and user_id = $2`, [id, user.id]);
  revalidatePath('/me');
}
