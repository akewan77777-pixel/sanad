export type ParsedKind = 'mcq' | 'true_false' | 'essay' | 'explain' | 'qa';

export type ParsedQuestion = {
  kind: ParsedKind;
  prompt: string;
  options?: string[];
  correctIndex?: number;
  correctBool?: boolean;
  modelAnswer?: string;
  /** «التصويب» / «التفسير» اللي بيتحفظ مع السؤال ويتعرض بعد الإجابة. */
  explanation?: string;
  points: number;
};

export type ParseResult = {
  questions: ParsedQuestion[];
  rejected: { prompt: string; reason: string }[];
  /** What the file actually contained, so the screen can say why nothing parsed. */
  diagnostics: { chars: number; lines: number; head: string[]; scanned: boolean };
};

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';

function normalize(raw: string): string {
  // PDFs often hand back Arabic presentation forms (ﻲ ﻟ ﺄ …) instead of the
  // letters; NFKC folds them back so the patterns below can match.
  let text = raw.normalize('NFKC');
  text = text.replace(/\r\n?/g, '\n').replace(/\u0640/g, '');
  text = text.replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)));
  // right-to-left extraction can leave the question number at the end of the
  // line («... التخطيط -١»): put it back in front where the parser expects it
  text = text
    .split('\n')
    .map((line) => {
      const m = line.match(/^(.*?)\s*[-–.)]\s*(\d{1,3})\s*$/);
      if (m && m[1].trim().length > 2 && !/^\s*\d/.test(line)) return `${m[2]}- ${m[1].trim()}`;
      return line;
    })
    .join('\n');
  text = text.replace(/\*\*/g, '').replace(/__+/g, '');
  text = text.replace(/[ \t]+/g, ' ');
  text = text.replace(/\n{3,}/g, '\n\n');
  return text;
}

const QUESTION_START = /^\s*(?:س(?:ؤال)?|Q)?\s*(\d{1,3})\s*[-.)–:]\s*/i;
const OPTION_LINE = /^\s*[(\[]?([أ-يa-dA-D]|[1-9]|[١-٩])\s*[)\].\-–:]\s*(.+)$/;
// the same marker written right-to-left: «(أ» or «أ(»
const OPTION_LINE_RTL = /^\s*\(([أ-يa-dA-D])\)?\s+(.+)$/;
const BULLET_LINE = /^\s*[-•*·]\s*(.+)$/;
const ANSWER_LINE = /^\s*(?:الإجابة\s*النموذجية|الإجابة\s*الصحيحة|الإجابة|الجواب|الاختيار\s*الصحيح|Correct\s*answer|Answer)\s*[:：\-–]?\s*(.+)$/i;
const EXPLAIN_LINE = /^\s*(?:التصويب|التصحيح|التفسير|الشرح|Correction|Explanation)\s*[:：\-–]?\s*(.+)$/i;
// «الإجابة: خطأ — التصويب: ...» في سطر واحد: نفصل الإجابة عن التصويب
const INLINE_EXPLAIN = /^(.*?)\s*(?:—|–|-|؛|;|,)?\s*(?:التصويب|التصحيح|التفسير|الشرح)\s*[:：]\s*(.+)$/;
const KIND_LINE = /^\s*(?:النوع|نوع\s*السؤال|نوع|Type)\s*[:：\-–]?\s*(.+)$/i;
const QUESTION_MARKER = /^\s*\[?\s*(?:س(?:ؤال)?|Q)\s*\d{1,3}\s*\]?\s*[:：\-.)–]?\s*/i;
const PROMPT_LABEL = /^\s*(?:السؤال|نص\s*السؤال|العبارة|Question)\s*[:：\-–]\s*/i;

function declaredKindOf(line: string): ParsedKind | null {
  const m = line.replace(QUESTION_MARKER, '').match(KIND_LINE);
  if (!m) return null;
  const v = m[1].toLowerCase();
  // «شرح» is the explanation section: an idea title plus its full explanation
  if (/شرح|explain/.test(v)) return 'explain';
  if (/صح|خطأ|خطا|true|false/.test(v)) return 'true_false';
  if (/سؤال\s*(و|\s*و)?\s*جواب|جواب|q\s*&\s*a/.test(v)) return 'qa';
  if (/مقال|essay|شرح|نموذج/.test(v)) return 'essay';
  if (/اختيار|mcq|multi/.test(v)) return 'mcq';
  return null;
}

function cleanPromptLine(line: string): string {
  return line.replace(QUESTION_MARKER, '').replace(PROMPT_LABEL, '').trim();
}

function isTrueWord(v: string) {
  return ['صح', 'صحيح', 'true', 'صواب'].includes(v.replace(/[.\s]/g, '').toLowerCase());
}
function isFalseWord(v: string) {
  return ['خطأ', 'خطا', 'خاطئ', 'غلط', 'false'].includes(v.replace(/[.\s]/g, '').toLowerCase());
}
function isTfWord(v: string) {
  return isTrueWord(v) || isFalseWord(v);
}

type Block = { lines: string[] };

function splitBlocks(text: string): Block[] {
  const lines = text.split('\n');
  const starts: number[] = [];
  lines.forEach((line, i) => {
    if (QUESTION_START.test(line) && !ANSWER_LINE.test(line) && !OPTION_LINE.test(line.replace(QUESTION_START, ''))) {
      starts.push(i);
    }
  });

  if (starts.length >= 2) {
    return starts.map((start, idx) => ({
      lines: lines.slice(start, idx + 1 < starts.length ? starts[idx + 1] : lines.length),
    }));
  }

  // Fallback: paragraphs separated by blank lines.
  const blocks: Block[] = [];
  let current: string[] = [];
  for (const line of lines) {
    if (!line.trim()) {
      if (current.length) {
        blocks.push({ lines: current });
        current = [];
      }
      continue;
    }
    current.push(line);
  }
  if (current.length) blocks.push({ lines: current });
  return blocks;
}

function parseBlock(block: Block): ParsedQuestion | { reason: string; prompt: string } {
  const lines = block.lines.map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return { reason: 'سؤال فاضي', prompt: '' };

  const promptParts: string[] = [];
  const options: { label: string; text: string; marked?: boolean }[] = [];
  let answer: string | null = null;
  let explanation: string | null = null;

  let declaredKind: ParsedKind | null = null;
  let first = cleanPromptLine(lines[0].replace(QUESTION_START, ''));
  const firstKind = declaredKindOf(lines[0]);
  if (firstKind) {
    declaredKind = firstKind;
    first = '';
  }
  if (first) promptParts.push(first);

  for (const line of lines.slice(1)) {
    const kindHere = declaredKindOf(line);
    if (kindHere) {
      declaredKind = kindHere;
      continue;
    }
    const ans = line.match(ANSWER_LINE);
    if (ans) {
      const raw = ans[1].trim();
      const inline = raw.match(INLINE_EXPLAIN);
      if (inline) {
        answer = inline[1].replace(/[\s—–\-؛;:,]+$/, '').trim();
        explanation = inline[2].trim();
      } else {
        answer = raw;
      }
      continue;
    }
    const exp = line.match(EXPLAIN_LINE);
    if (exp) {
      explanation = exp[1].trim();
      continue;
    }
    const opt = line.match(OPTION_LINE) ?? line.match(OPTION_LINE_RTL);
    if (opt) {
      const marked = /[✓✔√]/.test(opt[2]) || /\*+\s*$/.test(opt[2]);
      options.push({ label: opt[1], text: opt[2].replace(/[✓✔√*]+/g, '').trim(), marked });
      continue;
    }
    const bullet = line.match(BULLET_LINE);
    if (bullet) {
      const marked = /[✓✔√]/.test(bullet[1]) || /\*+\s*$/.test(bullet[1]);
      options.push({ label: String(options.length + 1), text: bullet[1].replace(/[✓✔√*]+/g, '').trim(), marked });
      continue;
    }
    if (!options.length && !answer) {
      const cleaned = cleanPromptLine(line);
      if (cleaned) promptParts.push(cleaned);
    }
  }

  const prompt = promptParts.join(' ').replace(/\s+/g, ' ').trim();
  if (prompt.length < 5) return { reason: 'نص السؤال قصير أو غير واضح', prompt };

  if (options.length === 1) return { reason: 'اختيار واحد فقط — ناقص', prompt };
  if (options.length > 6) return { reason: 'أكتر من ٦ اختيارات', prompt };

  const cleanAnswer = answer ? answer.replace(/[)\].\-–:\s]/g, '').trim() : '';
  const byLabel = cleanAnswer
    ? options.findIndex((o) => o.label === cleanAnswer || o.label.toLowerCase() === cleanAnswer.toLowerCase())
    : -1;
  if (!options.length && answer && (declaredKind === 'true_false' || isTfWord(answer))) {
    const word = isTfWord(answer) ? answer : '';
    if (word) {
      return { kind: 'true_false', prompt, options: ['صح', 'خطأ'], correctBool: isTrueWord(word), explanation: explanation ?? undefined, points: 1 };
    }
  }

  const tf = options.length === 2 && options.every((o) => isTfWord(o.text));

  if (tf) {
    let correct: boolean | null = null;
    const marked = options.find((o) => o.marked);
    if (marked) correct = isTrueWord(marked.text);
    if (correct === null && answer) {
      if (byLabel >= 0) correct = isTrueWord(options[byLabel].text);
      else if (isTfWord(answer)) correct = isTrueWord(answer);
      else if (options.some((o) => o.text === answer)) correct = isTrueWord(answer);
    }
    if (correct === null) return { reason: 'سؤال صح/خطأ من غير إجابة واضحة', prompt };
    return { kind: 'true_false', prompt, options: options.map((o) => o.text), correctBool: correct, explanation: explanation ?? undefined, points: 1 };
  }

  if (options.length >= 2) {
    let correctIndex = options.findIndex((o) => o.marked);
    if (correctIndex < 0 && byLabel >= 0) correctIndex = byLabel;
    if (correctIndex < 0 && answer) {
      const cleaned = answer.replace(/[.\s]/g, '');
      const byText = options.findIndex((o) => {
        const t = o.text.replace(/[.\s]/g, '');
        return t && (t === cleaned || cleaned.includes(t) || t.includes(cleaned));
      });
      if (byText >= 0) correctIndex = byText;
    }
    if (correctIndex < 0) return { reason: 'لا توجد إجابة صحيحة محددة للاختيارات', prompt };
    return {
      kind: 'mcq',
      prompt,
      options: options.map((o) => o.text),
      correctIndex,
      explanation: explanation ?? undefined,
      points: 1,
    };
  }

  // «شرح»: the idea is the title, the model answer is the explanation itself
  if (declaredKind === 'explain') {
    return {
      kind: 'explain',
      prompt,
      modelAnswer: answer ?? explanation ?? undefined,
      explanation: explanation ?? undefined,
      points: 0,
    };
  }

  // A block with no options is only an essay when something in it says so: a
  // declared type, a model answer or an explanation. Otherwise it is text the
  // parser could not read, and it is rejected instead of quietly becoming an
  // essay — a whole file used to land as essays that way.
  if (declaredKind === 'essay' || declaredKind === 'qa' || answer !== null || explanation !== null) {
    return {
      kind: declaredKind === 'qa' ? 'qa' : 'essay',
      prompt,
      modelAnswer: answer ?? undefined,
      explanation: explanation ?? undefined,
      points: 1,
    };
  }

  return {
    reason: 'مفيش اختيارات متعرّفة — لو السؤال مقالي اكتب «النوع: مقالي» أو سطر «الإجابة النموذجية:»',
    prompt,
  };
}

/**
 * A PDF often arrives as one long line per page: the text is there, the line
 * breaks are not. Put a break back in front of every question number and every
 * option letter so the same parser can read it.
 */
function rebreakInline(text: string): string {
  return text
    .replace(/([^\n])\s*(?=\b\d{1,3}\s*[-.)–]\s*\S)/g, '$1\n')
    .replace(/([^\n])\s*(?=[أ-يa-dA-D]\s*[)\]\-–]\s+\S)/g, '$1\n');
}

export function parseQuestions(raw: string): ParseResult {
  let text = normalize(raw);
  const linesOf = (t: string) => t.split('\n').filter((l) => l.trim()).length;
  let blocks = splitBlocks(text);
  // nothing split out, but there is a lot of text: the breaks were lost upstream
  if (blocks.length < 2 && text.length > 120 && linesOf(text) < 6) {
    const retried = normalize(rebreakInline(text));
    if (splitBlocks(retried).length > blocks.length) {
      text = retried;
      blocks = splitBlocks(text);
    }
  }
  const questions: ParsedQuestion[] = [];
  const rejected: { prompt: string; reason: string }[] = [];

  for (const block of blocks) {
    const parsed = parseBlock(block);
    if ('reason' in parsed) {
      if (parsed.prompt || block.lines.join('').trim().length > 0) rejected.push(parsed);
      continue;
    }
    questions.push(parsed);
  }

  const head = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 3);
  return {
    questions,
    rejected,
    diagnostics: { chars: text.length, lines: linesOf(text), head, scanned: text.length < 40 },
  };
}

export function countKinds(questions: ParsedQuestion[]) {
  return {
    total: questions.length,
    mcq: questions.filter((q) => q.kind === 'mcq').length,
    true_false: questions.filter((q) => q.kind === 'true_false').length,
    essay: questions.filter((q) => q.kind === 'essay').length,
    qa: questions.filter((q) => q.kind === 'qa').length,
    explain: questions.filter((q) => q.kind === 'explain').length,
  };
}
