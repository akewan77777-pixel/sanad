import { AI_MODEL } from './ai';

/**
 * تصحيح مقالي بمساعدة الذكاء الاصطناعي: بياخد السؤال والإجابة النموذجية
 * وإجابة الطالب، ويرجّع درجة مقترحة + سبب + تعليق للطالب. الأدمن هو اللي
 * يعتمد أو يعدّل — الاقتراح مش درجة نهائية.
 */
export type GradeSuggestion = { score: number; reason: string; comment: string; confidence: 'high' | 'medium' | 'low' };

function provider() {
  const gemini = (process.env.GEMINI_API_KEY ?? '').trim();
  if (gemini.length > 20) {
    const model = (process.env.GEMINI_MODEL ?? 'gemini-2.0-flash').trim();
    return {
      kind: 'gemini' as const,
      key: gemini,
      url: `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${gemini}`,
    };
  }
  const openai = (process.env.OPENAI_API_KEY ?? '').trim();
  if (openai.length > 20) {
    return { kind: 'openai' as const, key: openai, url: 'https://api.openai.com/v1/chat/completions' };
  }
  return null;
}

export function gradeConfigured() {
  return provider() !== null;
}

const SYSTEM = [
  'أنت مصحح أكاديمي في كلية التجارة. تصحح إجابة طالب على سؤال مقالي.',
  'قواعد: التزم بالإجابة النموذجية كمرجع أساسي. لا تخترع معلومات. لو الإجابة النموذجية ناقصة، صحح على أساس صحة المحتوى العلمي.',
  'الدرجة لازم تكون رقم بين 0 والدرجة النهائية للسؤال، وممكن تكون كسر (نصف درجة مسموح).',
  'السبب (reason) للمصحح: مختصر، يقول إيه اللي الطالب غطاه وإيه اللي ناقص، في جملتين.',
  'التعليق (comment) للطالب: جملة أو جملتين بالعربي البسيط، تشجّع وتقول إيه اللي ينقص.',
  'confidence: high لو الإجابة واضحة، medium لو فيها اجتهاد، low لو مش قادرة تحكم.',
  'ردك JSON فقط بالشكل: {"score": number, "reason": string, "comment": string, "confidence": "high|medium|low"}',
].join('\n');

export async function suggestGrade(input: {
  prompt: string;
  modelAnswer: string;
  answer: string;
  maxPoints: number;
}): Promise<GradeSuggestion | null> {
  const p = provider();
  if (!p) return null;

  const user = [
    `السؤال (الدرجة النهائية ${input.maxPoints}):`,
    input.prompt.slice(0, 4000),
    '',
    'الإجابة النموذجية:',
    (input.modelAnswer || 'غير متوفرة — صحح على أساس صحة المحتوى.').slice(0, 6000),
    '',
    'إجابة الطالب:',
    input.answer.slice(0, 6000),
  ].join('\n');

  try {
    let text = '';
    if (p.kind === 'gemini') {
      const res = await fetch(p.url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM }] },
          contents: [{ role: 'user', parts: [{ text: user }] }],
          generationConfig: { temperature: 0.2, responseMimeType: 'application/json' },
        }),
      });
      if (!res.ok) return null;
      const json = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
      text = json.candidates?.[0]?.content?.parts?.map((x) => x.text ?? '').join('') ?? '';
    } else {
      const res = await fetch(p.url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${p.key}` },
        body: JSON.stringify({
          model: AI_MODEL,
          temperature: 0.2,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: SYSTEM },
            { role: 'user', content: user },
          ],
        }),
      });
      if (!res.ok) return null;
      const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      text = json.choices?.[0]?.message?.content ?? '';
    }

    const raw = text.trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
    const parsed = JSON.parse(raw) as Partial<GradeSuggestion>;
    const score = Number(parsed.score);
    if (!Number.isFinite(score)) return null;
    return {
      score: Math.max(0, Math.min(input.maxPoints, Math.round(score * 2) / 2)),
      reason: String(parsed.reason ?? '').slice(0, 800),
      comment: String(parsed.comment ?? '').slice(0, 600),
      confidence: parsed.confidence === 'high' || parsed.confidence === 'low' ? parsed.confidence : 'medium',
    };
  } catch {
    return null;
  }
}
