import { one, q } from './db';
import { setSetting } from './settings';

/**
 * «الشرح»: the admin uploads one JSON file per subject with the ideas of the
 * book, and the student reads them chapter by chapter. The content is stored in
 * commerce.settings under explain.<subjectId>, so nothing about the schema moves.
 */
export type ExplainIdea = { id: number; chapter: string; q: string; exp: string };
export type ExplainBook = { name: string; ideas: ExplainIdea[]; updatedAt: string };

const key = (subjectId: string) => `explain.${subjectId}`;

export function parseExplain(raw: unknown): { ok: true; book: Omit<ExplainBook, 'updatedAt'> } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') return { ok: false, error: 'الملف مش JSON صالح.' };
  const doc = raw as { name?: unknown; questions?: unknown };
  const list = Array.isArray(doc.questions) ? doc.questions : null;
  if (!list) return { ok: false, error: 'الملف لازم يكون فيه questions: [...]' };
  const ideas: ExplainIdea[] = [];
  list.forEach((item, i) => {
    const row = item as { id?: unknown; chapter?: unknown; q?: unknown; exp?: unknown };
    const qText = String(row?.q ?? '').trim();
    const exp = String(row?.exp ?? '').trim();
    if (!qText && !exp) return;
    ideas.push({
      id: Number(row?.id) || i + 1,
      chapter: String(row?.chapter ?? '').trim() || 'عام',
      q: qText || `فكرة ${i + 1}`,
      exp,
    });
  });
  if (!ideas.length) return { ok: false, error: 'مفيش أفكار فيها شرح — كل عنصر لازم يكون فيه q و exp.' };
  return { ok: true, book: { name: String(doc.name ?? '').trim() || 'الشرح', ideas } };
}

export async function saveExplain(subjectId: string, book: Omit<ExplainBook, 'updatedAt'>) {
  await setSetting(key(subjectId), { ...book, updatedAt: new Date().toISOString() });
}

export async function getExplain(subjectId: string): Promise<ExplainBook | null> {
  const row = await one<{ value: ExplainBook }>(`select value from commerce.settings where key = $1`, [key(subjectId)]);
  if (!row?.value || !Array.isArray(row.value.ideas)) return null;
  return row.value;
}

export async function clearExplain(subjectId: string) {
  await q(`delete from commerce.settings where key = $1`, [key(subjectId)]);
}
