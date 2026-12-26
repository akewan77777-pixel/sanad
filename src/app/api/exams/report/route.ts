import { BRAND } from '@/lib/brand';
import { NextResponse } from 'next/server';
import { getSessionUser } from '../../../../lib/session';
import { exec, one } from '../../../../lib/db';
import { logAudit } from '../../../../lib/audit';
import { notifyOwnerEvent } from '../../../../lib/notify';
import { addReport } from '../../../../lib/question-reports';

/**
 * A student says a question is wrong. The report lands in the admins' bell and
 * on the owner's feed; nothing about the question changes here.
 */
export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const body = (await req.json().catch(() => ({}))) as { questionId?: string; note?: string; reason?: string };
  const questionId = String(body.questionId ?? '');
  const note = String(body.note ?? '').trim().slice(0, 300);
  const reason = String(body.reason ?? '').trim().slice(0, 40);
  if (!questionId) return NextResponse.json({ error: 'bad_request' }, { status: 400 });

  // Only a student who actually sat this exam can report one of its questions.
  const row = await one<{ id: string; prompt: string; exam: string; subject: string }>(
    `select q.id, q.prompt, e.title as exam, s.name_ar as subject
       from commerce.questions q
       join commerce.exams e on e.id = q.exam_id
       join commerce.subjects s on s.id = e.subject_id
      where q.id = $1
        and exists (
          select 1 from commerce.attempts a
           where a.exam_id = q.exam_id and a.user_id = $2 and a.status <> 'in_progress'
        )`,
    [questionId, user.id],
  );
  if (!row) return NextResponse.json({ error: 'not_found' }, { status: 404 });

  // the report is kept per question so the admin can group, read and close it
  await addReport(questionId, {
    at: new Date().toISOString(),
    reason: reason || 'other',
    note,
    userId: user.id,
    name: user.full_name,
  }).catch(() => null);

  await exec(
    `insert into commerce.notifications (user_id, title, body)
     select id, 'سؤال فيه شكوى', $1 from commerce.users where role = 'admin' and is_active`,
    [`${user.full_name} (${user.phone}) بلّغ عن سؤال في «${row.exam}»: ${row.prompt.slice(0, 160)}${note ? ` — ملاحظته: ${note}` : ''}`],
  ).catch(() => null);

  await notifyOwnerEvent(
    'question_report',
    [
      `<b>${BRAND.name}</b>`,
      '⚠️ <b>طالب بلّغ عن سؤال</b>',
      `الطالب: ${user.full_name} · ${user.phone}`,
      `الاختبار: ${row.exam}`,
      `المادة: ${row.subject}`,
      `السؤال: ${row.prompt.slice(0, 300)}`,
      ...(note ? [`ملاحظته: ${note}`] : []),
    ].join('\n'),
  );

  await logAudit({ actorId: user.id, actorPhone: user.phone, action: 'exam.question_reported', entity: 'question', entityId: questionId }).catch(() => null);
  return NextResponse.json({ ok: true });
}
