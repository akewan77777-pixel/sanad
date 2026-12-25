/** Digits, separators and the words a student actually types. */

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

export function normalize(input: string): string {
  let out = '';
  for (const ch of input) {
    const ar = AR_DIGITS.indexOf(ch);
    const fa = FA_DIGITS.indexOf(ch);
    if (ar > -1) out += String(ar);
    else if (fa > -1) out += String(fa);
    else if (ch === '٪') out += '%';
    else if (ch === '،') out += ',';
    else if (ch === '×') out += '*';
    else if (ch === '÷') out += '/';
    else if (ch === '−' || ch === '–' || ch === '—') out += '-';
    else out += ch;
  }
  return out;
}

export type Step = { label: string; detail: string; value: number };

export type Result = {
  value: number;
  steps: Step[];
  debit: number;
  credit: number;
  reading: { ratio: string; meaning: string } | null;
  error?: string;
};

const nf = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });

export function fmt(n: number): string {
  if (!Number.isFinite(n)) return '—';
  return nf.format(Math.round(n * 100) / 100);
}

/** «١٢٠٠٠ ناقص ١٠٪ خصم تجاري + ١٤٪ ضريبة» → ١١٣٩٢ with its steps. */
const KEYWORDS: { match: RegExp; kind: 'trade' | 'cash' | 'tax' | 'simple' | 'compound' | 'pv' | 'dep' }[] = [
  { match: /خصم\s*تجاري|خصم\s*تجارى/, kind: 'trade' },
  { match: /خصم\s*نقدي|خصم\s*نقدى/, kind: 'cash' },
  { match: /ضريبة|ضريبه/, kind: 'tax' },
  { match: /فائدة\s*مركبة|فائده\s*مركبه/, kind: 'compound' },
  { match: /فائدة\s*بسيطة|فائده\s*بسيطه/, kind: 'simple' },
  { match: /قيمة\s*حالية|قيمه\s*حاديه|قيمة\s*حاليه/, kind: 'pv' },
];

function keywordOf(segment: string) {
  for (const k of KEYWORDS) if (k.match.test(segment)) return k.kind;
  return null;
}

export function evaluate(raw: string): Result {
  const text = normalize(raw).replace(/٫/g, '.').replace(/\s+/g, ' ').trim();
  const empty: Result = { value: 0, steps: [], debit: 0, credit: 0, reading: null };
  if (!text) return empty;

  // split into operands, keeping the operator in front of each one
  const parts = text
    .replace(/\+/g, ' + ')
    .replace(/-/g, ' - ')
    .replace(/\*/g, ' * ')
    .replace(/\//g, ' / ')
    .replace(/ناقص/g, ' - ')
    .replace(/زايد|زائد|زود/g, ' + ')
    .replace(/في/g, ' * ')
    .replace(/على/g, ' / ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);

  let value = NaN;
  let op = '+';
  const steps: Step[] = [];
  let debit = 0;
  let credit = 0;
  let lastPercent: { rate: number; kind: string | null } | null = null;

  for (let i = 0; i < parts.length; i++) {
    const token = parts[i];
    if (token === '+' || token === '-' || token === '*' || token === '/') {
      op = token;
      continue;
    }
    const numMatch = token.match(/^(-?\d+(?:\.\d+)?)(%?)$/);
    if (!numMatch) {
      // a bare keyword with no number: give it the running amount
      const kind = keywordOf(token);
      if (kind && Number.isFinite(value)) {
        steps.push({ label: token, detail: 'محتاج نسبة أو مبلغ', value });
      }
      continue;
    }
    const amount = Number(numMatch[1]);
    const isPercent = numMatch[2] === '%';

    // the words that follow the number describe what it is
    let words = '';
    let j = i + 1;
    while (j < parts.length && parts[j] !== '+' && parts[j] !== '-' && parts[j] !== '*' && parts[j] !== '/') {
      words += ' ' + parts[j];
      j++;
    }
    const kind = keywordOf(words);

    if (!Number.isFinite(value)) {
      value = amount;
      if (kind === 'tax') {
        // «١٠٠٠ + ١٤٪ ضريبة» handled below; a lone amount is just the amount
      }
      debit += amount;
      steps.push({ label: words.trim() || 'المبلغ', detail: fmt(amount), value: amount });
      continue;
    }

    let delta = 0;
    if (op === '*') {
      value = value * amount;
      steps.push({ label: `× ${fmt(amount)}`, detail: fmt(value), value });
    } else if (op === '/') {
      if (amount === 0) return { ...empty, error: 'مينفعش القسمة على صفر' };
      value = value / amount;
      steps.push({ label: `÷ ${fmt(amount)}`, detail: fmt(value), value });
    } else if (isPercent) {
      const portion = (value * amount) / 100;
      lastPercent = { rate: amount, kind };
      if (op === '-' || kind === 'trade' || kind === 'cash') {
        value = value - portion;
        credit += portion;
        steps.push({
          label: `${kind === 'trade' ? 'خصم تجاري' : kind === 'cash' ? 'خصم نقدي' : 'ناقص'} ${fmt(amount)}٪`,
          detail: `${fmt(portion)} من ${fmt(value + portion)} → ${fmt(value)}`,
          value,
        });
      } else {
        value = value + portion;
        debit += portion;
        steps.push({
          label: `${kind === 'tax' ? 'ضريبة' : 'زايد'} ${fmt(amount)}٪`,
          detail: `${fmt(portion)} على ${fmt(value - portion)} → ${fmt(value)}`,
          value,
        });
      }
    } else if (op === '-') {
      value = value - amount;
      credit += amount;
      steps.push({ label: `− ${fmt(amount)}`, detail: fmt(value), value });
    } else {
      value = value + amount;
      debit += amount;
      steps.push({ label: `+ ${fmt(amount)}`, detail: fmt(value), value });
    }
    op = '+';
    i = j - 1;
  }

  if (!Number.isFinite(value)) return { ...empty, error: 'مش قادر أقرأ الأرقام' };

  let reading: Result['reading'] = null;
  if (lastPercent) {
    const meaning =
      lastPercent.kind === 'tax'
        ? 'يُضاف للمبلغ'
        : lastPercent.kind === 'trade'
          ? 'خصم على الفاتورة'
          : lastPercent.kind === 'cash'
            ? 'خصم مقابل السداد'
            : 'نسبة من المبلغ';
    reading = { ratio: `${fmt(lastPercent.rate)}٪`, meaning };
  }

  return { value, steps, debit, credit, reading };
}
