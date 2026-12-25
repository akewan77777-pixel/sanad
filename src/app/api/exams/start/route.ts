import { NextResponse } from 'next/server';
import { getSessionUser } from '../../../../lib/session';
import { startExamAttempt } from '../../../../lib/exam-service';

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { examId?: string };
  const examId = String(body.examId ?? '');
  if (!examId) return NextResponse.json({ error: 'bad request' }, { status: 400 });
  const result = await startExamAttempt(examId, user);
  if ('error' in result) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json({ ok: true, redirect: `/exams/${examId}/attempt/${result.attemptId}` });
}
