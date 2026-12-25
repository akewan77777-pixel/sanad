import { one } from '../../../../lib/db';
import { requirePerm } from '../../../../lib/session';
import { gradeConfigured, suggestGrade } from '../../../../lib/ai-grade';
import { exec } from '../../../../lib/db';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** اقتراح درجة لمقالي: بيرجع الدرجة والسبب والتعليق، وبيحفظ الاقتراح مع الإجابة. */
export async function POST(request: Request) {
  await requirePerm('attempts');
  if (!gradeConfigured()) {
    return Response.json({ error: 'الذكاء الاصطناعي مش متظبط على السيرفر.' }, { status: 503 });
  }

  const body = (await request.json().catch(() => null)) as { answerId?: string } | null;
  const answerId = String(body?.answerId ?? '');
  if (!/^[0-9a-f-]{36}$/i.test(answerId)) return Response.json({ error: 'إجابة غير معروفة.' }, { status: 400 });

  const row = await one<{
    prompt: string;
    model_answer: string | null;
    explanation: string | null;
    points: string;
    essay_text: string | null;
  }>(
    `select q.prompt, q.model_answer, q.explanation, q.points::text as points, a.essay_text
       from commerce.answers a join commerce.questions q on q.id = a.question_id
      where a.id = $1`,
    [answerId],
  );
  if (!row) return Response.json({ error: 'الإجابة مش موجودة.' }, { status: 404 });

  const answer = (row.essay_text ?? '').trim();
  if (answer.length < 2) return Response.json({ error: 'الطالب ماسابش إجابة.' }, { status: 400 });

  const suggestion = await suggestGrade({
    prompt: row.prompt,
    modelAnswer: row.model_answer || row.explanation || '',
    answer,
    maxPoints: Number(row.points),
  });
  if (!suggestion) return Response.json({ error: 'الاقتراح فشل — جرّب تاني.' }, { status: 502 });

  await exec(
    `update commerce.answers set ai_score = $2, ai_reason = $3, ai_note = $4, ai_at = now() where id = $1`,
    [answerId, suggestion.score, suggestion.reason, suggestion.comment],
  );

  return Response.json(suggestion);
}
