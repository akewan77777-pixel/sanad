import { NextRequest } from 'next/server';
import { getSessionUser } from '../../../../lib/session';
import { adminCan } from '../../../../lib/admin-perms';
import { parseQuestions, type ParsedQuestion } from '../../../../lib/parse-questions';
import { geminiJson, aiKey } from '../../../../lib/lecture-ai';

export const dynamic = 'force-dynamic';
export const maxDuration = 120;

const MAX_PDF_BYTES = 8 * 1024 * 1024;

type AiQuestion = {
  kind?: string;
  prompt?: string;
  options?: string[];
  correctIndex?: number;
  correctBool?: boolean;
  modelAnswer?: string;
};

const INSTRUCTIONS = `أنت تقرأ ملف أسئلة اختبار جامعي بالعربي وتحوّله لأسئلة منظمة.
رجّع JSON فقط بالشكل: {"questions":[{"kind":"mcq|true_false|essay","prompt":"نص السؤال","options":["أ","ب","ج","د"],"correctIndex":0,"correctBool":true,"modelAnswer":"..."}]}
قواعد:
- كل سؤال مرقّم في الملف = عنصر واحد.
- correctIndex رقم الاختيار الصح يبدأ من 0. لو المفتاح مش مذكور في الملف، سيب correctIndex فاضي (null) ومتخمّنش.
- لو السؤال صح/خطأ: kind = true_false و correctBool = true أو false.
- لو السؤال مقالي: kind = essay و modelAnswer = الإجابة النموذجية لو موجودة.
- النص ممكن يكون مقلوب أو مقطّع (PDF عربي) — رتّبه بالعربي الصحيح.
- متضيفش أسئلة من عندك ومتغيّرش معنى السؤال.`;

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || user.role !== 'admin') return Response.json({ error: 'unauthorized' }, { status: 401 });
  if (!(await adminCan(user, 'exams'))) return Response.json({ error: 'forbidden' }, { status: 403 });

  const body = (await req.json().catch(() => null)) as { text?: string; pdfBase64?: string } | null;
  const text = String(body?.text ?? '');
  const pdfBase64 = String(body?.pdfBase64 ?? '');

  // 1) the plain parser first: free, instant, and right for a clean text file
  const local = parseQuestions(text);
  if (local.questions.length > 0) {
    return Response.json({ ok: true, via: 'text', questions: local.questions, diagnostics: local.diagnostics, rejected: local.rejected.length });
  }

  // 2) nothing parsed: hand the real file to the model, which reads scans and
  //    reversed Arabic too — the case that used to end in «مفيش أسئلة».
  if (!aiKey()) {
    return Response.json({
      ok: false,
      via: 'none',
      error: 'no_ai',
      message: 'مفيش مفتاح تحليل متاح على السيرفر، والقراءة العادية لقيت ٠ سؤال.',
      diagnostics: local.diagnostics,
    });
  }

  const parts: ({ text: string } | { inlineData: { mimeType: string; data: string } })[] = [{ text: INSTRUCTIONS }];
  const bytes = pdfBase64 ? Buffer.from(pdfBase64, 'base64').length : 0;
  if (pdfBase64 && bytes > 0 && bytes <= MAX_PDF_BYTES) {
    parts.push({ inlineData: { mimeType: 'application/pdf', data: pdfBase64 } });
    parts.push({ text: 'دي أسئلة الاختبار في الملف.' });
  } else if (text.trim()) {
    parts.push({ text: `النص المستخرج من الملف:\n${text.slice(0, 120000)}` });
  } else {
    return Response.json({ ok: false, via: 'none', error: 'empty', message: 'الملف فاضي أو أكبر من الحد.', diagnostics: local.diagnostics });
  }

  try {
    const out = await geminiJson<{ questions?: AiQuestion[] }>(parts);
    const questions: ParsedQuestion[] = (out.questions ?? [])
      .map((q): ParsedQuestion | null => {
        const prompt = String(q.prompt ?? '').trim();
        if (prompt.length < 5) return null;
        const kind = q.kind === 'true_false' || q.kind === 'essay' ? q.kind : 'mcq';
        if (kind === 'essay') {
          return { kind: 'essay' as const, prompt, modelAnswer: q.modelAnswer ? String(q.modelAnswer).slice(0, 4000) : undefined, points: 1 };
        }
        if (kind === 'true_false') {
          const correctBool = typeof q.correctBool === 'boolean' ? q.correctBool : undefined;
          return { kind: 'true_false' as const, prompt, options: ['صح', 'خطأ'], correctBool, points: 1 };
        }
        const options = (q.options ?? []).map((o) => String(o).trim()).filter(Boolean).slice(0, 6);
        if (options.length < 2) return null;
        const idx = typeof q.correctIndex === 'number' && q.correctIndex >= 0 && q.correctIndex < options.length ? q.correctIndex : undefined;
        return { kind: 'mcq' as const, prompt, options, correctIndex: idx, points: 1 };
      })
      .filter((q): q is ParsedQuestion => Boolean(q));

    if (!questions.length) {
      return Response.json({
        ok: false,
        via: 'ai',
        error: 'no_questions',
        message: 'قرأت الملف بالكامل ومفيش أسئلة واضحة جواه — لو الملف صور ممسوحة، جرّب نسخة أوضح.',
        diagnostics: local.diagnostics,
      });
    }
    return Response.json({ ok: true, via: 'ai', questions, diagnostics: local.diagnostics });
  } catch (err) {
    return Response.json({
      ok: false,
      via: 'ai',
      error: 'ai_failed',
      message: `القراءة العادية لقيت ٠ سؤال، ومحاولة القراءة الذكية فشلت (${(err as Error).message.slice(0, 120)}).`,
      diagnostics: local.diagnostics,
    });
  }
}
