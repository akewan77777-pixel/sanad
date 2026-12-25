'use server';

import { revalidatePath } from 'next/cache';
import { getSessionUser } from '../../../lib/session';
import { logAudit } from '../../../lib/audit';
import { parseExplain, saveExplain, clearExplain } from '../../../lib/explain';
import { parseQuestions } from '../../../lib/parse-questions';

/** «الشرح»: one JSON file per subject, uploaded from the subject page. */
export async function uploadExplain(fd: FormData): Promise<{ ok: boolean; error?: string; ideas?: number; chapters?: number }> {
  const user = await getSessionUser();
  if (!user || user.role !== 'admin') return { ok: false, error: 'unauthorized' };
  const subjectId = String(fd.get('subjectId') ?? '');
  if (!subjectId) return { ok: false, error: 'مفيش مادة محددة.' };

  const file = fd.get('file');
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: 'اختار ملف JSON الأول.' };
  if (file.size > 4 * 1024 * 1024) return { ok: false, error: 'الملف أكبر من ٤ ميجا — قسّمه على فصول.' };

  const text = await file.text();
  let book: { name: string; ideas: { id: number; chapter: string; q: string; exp: string }[] } | null = null;

  if (file.name.toLowerCase().endsWith('.json')) {
    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch {
      return { ok: false, error: 'الملف مش JSON صالح — اتأكد إنه محفوظ كـ .json.' };
    }
    const parsed = parseExplain(raw);
    if (!parsed.ok) return { ok: false, error: parsed.error };
    book = parsed.book;
  } else {
    // the same TXT format the question import uses, with «نوع: شرح»
    const parsed = parseQuestions(text);
    const ideas = parsed.questions
      .filter((q) => q.kind === 'explain')
      .map((q, i) => ({ id: i + 1, chapter: '', q: q.prompt, exp: q.modelAnswer ?? '' }));
    if (!ideas.length) {
      const others = parsed.questions.length;
      return {
        ok: false,
        error:
          `مفيش أفكار شرح في الملف (لقيت ${others} سؤال بنوع تاني). ` +
          'كل فكرة لازم تبدأ بـ «[سؤال N] نوع: شرح» وبعدها «السؤال:» و«الإجابة النموذجية:».',
      };
    }
    book = { name: file.name.replace(/\.[a-z0-9]+$/i, '').slice(0, 80), ideas };
  }

  await saveExplain(subjectId, book);
  const chapters = new Set(book.ideas.map((i) => i.chapter || 'عام')).size;
  await logAudit({
    actorId: user.id,
    actorPhone: user.phone,
    action: 'admin.explain_uploaded',
    entity: 'subject',
    entityId: subjectId,
    meta: { name: book.name, ideas: book.ideas.length, chapters },
  });
  revalidatePath(`/admin/subjects/${subjectId}`);
  revalidatePath('/admin/subjects');
  return { ok: true, ideas: book.ideas.length, chapters };
}

export async function removeExplain(fd: FormData): Promise<{ ok: boolean; error?: string }> {
  const user = await getSessionUser();
  if (!user || user.role !== 'admin') return { ok: false, error: 'unauthorized' };
  const subjectId = String(fd.get('subjectId') ?? '');
  if (!subjectId) return { ok: false, error: 'مفيش مادة محددة.' };
  await clearExplain(subjectId);
  await logAudit({ actorId: user.id, actorPhone: user.phone, action: 'admin.explain_removed', entity: 'subject', entityId: subjectId });
  revalidatePath(`/admin/subjects/${subjectId}`);
  return { ok: true };
}
