import { BRAND } from './brand';
/**
 * Lecture pipeline: turn an uploaded lecture (PDF or photos) into a summary
 * and a set of review questions. Everything here runs server-side only.
 */

// gemini-2.x is retired for new keys; these are the ones the key answers to now
const MODEL_CHAIN = Array.from(
  new Set(
    [
      process.env.GEMINI_MODEL,
      'gemini-3.5-flash-lite',
      'gemini-3.5-flash',
      'gemini-3.6-flash',
      'gemini-flash-lite-latest',
    ].filter((m): m is string => Boolean(m && m.trim())),
  ),
);

export function aiKey(): string | null {
  const key = (process.env.GEMINI_API_KEY ?? '').trim();
  return key.length > 20 ? key : null;
}

type Part = { text: string } | { inlineData: { mimeType: string; data: string } };

const RETRYABLE = new Set([400, 404, 408, 429, 500, 502, 503, 504]);

async function callModel(model: string, key: string, parts: Part[], json: boolean) {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts }],
        generationConfig: json ? { responseMimeType: 'application/json', temperature: 0.2 } : { temperature: 0.3 },
      }),
    },
  );
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    const err = new Error(`model ${model} failed: ${res.status} ${body.slice(0, 200)}`);
    (err as Error & { status?: number }).status = res.status;
    throw err;
  }
  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
  return text;
}

/** Ask Gemini and parse JSON, walking the model chain when a model is unavailable. */
export async function geminiJson<T>(parts: Part[]): Promise<T> {
  const key = aiKey();
  if (!key) throw new Error('NO_KEY');
  let lastError: unknown = null;
  for (const model of MODEL_CHAIN) {
    try {
      const text = await callModel(model, key, parts, true);
      const cleaned = text.trim().replace(/^```json\s*/i, '').replace(/^```\s*/, '').replace(/```$/, '').trim();
      try {
        return JSON.parse(cleaned) as T;
      } catch {
        const start = cleaned.indexOf('{');
        const end = cleaned.lastIndexOf('}');
        if (start >= 0 && end > start) return JSON.parse(cleaned.slice(start, end + 1)) as T;
        throw new Error('BAD_JSON');
      }
    } catch (err) {
      lastError = err;
      const status = (err as Error & { status?: number }).status;
      if (status && !RETRYABLE.has(status)) break;
    }
  }
  throw lastError instanceof Error ? lastError : new Error('MODEL_FAILED');
}

export async function geminiText(parts: Part[]): Promise<string> {
  const key = aiKey();
  if (!key) throw new Error('NO_KEY');
  let lastError: unknown = null;
  for (const model of MODEL_CHAIN) {
    try {
      return await callModel(model, key, parts, false);
    } catch (err) {
      lastError = err;
      const status = (err as Error & { status?: number }).status;
      if (status && !RETRYABLE.has(status)) break;
    }
  }
  throw lastError instanceof Error ? lastError : new Error('MODEL_FAILED');
}

/** Text of a PDF, page by page, joined with newlines. */
export async function extractPdfText(bytes: Uint8Array): Promise<string> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pdfjs: any = await import('pdfjs-dist/legacy/build/pdf.js').then((m: any) => (m.default ?? m));
  const doc = await pdfjs.getDocument({
    data: bytes,
    useWorkerFetch: false,
    isEvalSupported: false,
    useSystemFonts: true,
  }).promise;
  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i += 1) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const line = content.items
      .map((item: { str?: string }) => (typeof item.str === 'string' ? item.str : ''))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (line) pages.push(line);
  }
  return pages.join('\n\n');
}

/** Split long text into chunks that stay inside one model request. */
export function chunkText(text: string, size = 9000): string[] {
  const clean = text.replace(/\r/g, '').trim();
  if (clean.length <= size) return clean ? [clean] : [];
  const paragraphs = clean.split(/\n{2,}/);
  const chunks: string[] = [];
  let current = '';
  for (const paragraph of paragraphs) {
    if ((current + paragraph).length > size && current) {
      chunks.push(current.trim());
      current = '';
    }
    if (paragraph.length > size) {
      for (let i = 0; i < paragraph.length; i += size) chunks.push(paragraph.slice(i, i + size));
    } else {
      current += `${paragraph}\n\n`;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

export type GeneratedQuestion = {
  kind: 'mcq' | 'truefalse';
  prompt: string;
  options: { label: string; correct: boolean }[];
  explanation?: string;
};

const SUMMARY_INSTRUCTIONS = `أنت مساعد أكاديمي في منصة ${BRAND.name}.
لخّص النص التالي تلخيصًا دراسيًا منظمًا بالفصحى:
- ابدأ بجملة تحدد موضوع المحاضرة.
- اعرض النقاط الأساسية في نقاط قصيرة، بأرقام أو شرطات.
- اشرح أي تعريف أو معادلة أو تصنيف ورد في النص.
- اختم بثلاث نقاط «يجب أن تتذكرها».
- لا تضف معلومة غير موجودة في النص، ولا تخترع أرقامًا أو أسماء.
أعد النتيجة كنص عادي منسق، بدون رموز ماركداون معقدة.`;

const QUESTIONS_INSTRUCTIONS = `أنت مساعد أكاديمي في منصة ${BRAND.name}.
من النص التالي اكتب أسئلة مراجعة بالفصحى:
- من 4 إلى 6 أسئلة اختيار من متعدد، لكل سؤال 4 خيارات وخيار صحيح واحد فقط.
- من 1 إلى 2 سؤال صح أو خطأ.
- كل سؤال له شرح قصير يوضح الإجابة من النص.
- لا تخترع معلومة غير موجودة في النص.
أعد JSON بالشكل التالي فقط:
{"questions":[{"kind":"mcq","prompt":"...","options":[{"label":"...","correct":true},{"label":"...","correct":false},{"label":"...","correct":false},{"label":"...","correct":false}],"explanation":"..."},{"kind":"truefalse","prompt":"...","options":[{"label":"صح","correct":true},{"label":"خطأ","correct":false}],"explanation":"..."}]}`;

export async function summariseChunk(text: string, index: number, total: number): Promise<string> {
  const header = total > 1 ? `هذا الجزء ${index + 1} من ${total} من المحاضرة.\n\n` : '';
  return geminiText([{ text: `${SUMMARY_INSTRUCTIONS}\n\n${header}النص:\n${text}` }]);
}

export async function questionsForChunk(text: string): Promise<GeneratedQuestion[]> {
  const out = await geminiJson<{ questions?: GeneratedQuestion[] }>([
    { text: `${QUESTIONS_INSTRUCTIONS}\n\nالنص:\n${text}` },
  ]);
  const list = Array.isArray(out.questions) ? out.questions : [];
  return list
    .filter((q) => q && typeof q.prompt === 'string' && Array.isArray(q.options) && q.options.length >= 2)
    .map((q) => ({
      kind: (q.kind === 'truefalse' ? 'truefalse' : 'mcq') as GeneratedQuestion['kind'],
      prompt: String(q.prompt).slice(0, 600),
      options: q.options.slice(0, 6).map((o) => ({ label: String(o.label).slice(0, 300), correct: Boolean(o.correct) })),
      explanation: q.explanation ? String(q.explanation).slice(0, 600) : undefined,
    }))
    .filter((q) => q.options.some((o) => o.correct));
}

/** Read an image lecture with the model and return plain text. */
export async function extractImageText(base64: string, mimeType: string): Promise<string> {
  const text = await geminiText([
    {
      text: 'استخرج كل النص المكتوب في هذه الصورة كما هو، سطرًا بسطر، بالفصحى، دون تعليق أو وصف. لو الصورة غير مقروءة فأعد كلمة: غير_مقروء.',
    },
    { inlineData: { mimeType, data: base64 } },
  ]);
  return text.trim();
}
