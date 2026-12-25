import { NextResponse } from 'next/server';
import { getSessionUser } from '../../../../lib/session';
import { gradeAttempt } from '../../../../lib/exam-service';

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { attemptId?: string };
  const attemptId = String(body.attemptId ?? '');
  if (!attemptId) return NextResponse.json({ error: 'bad request' }, { status: 400 });
  const result = await gradeAttempt(attemptId, user);
  if ('error' in result) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json({ ok: true, redirect: `/exams/${result.examId}/result/${result.attemptId}` });
}
