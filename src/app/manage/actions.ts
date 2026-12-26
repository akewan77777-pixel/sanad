'use server';

import { revalidatePath } from 'next/cache';
import { createSubject, setStudentActive, deleteStudent, publishAnnouncement, addItemToSubject, addFileToSubject } from '@/lib/manage/data';
import { requirePerm, permsOf, setPerms, who, type Perms } from '@/lib/manage/perms';

export type Act = { ok: boolean; message: string };

/** Every action goes through the same gate: the permission is read from the
 *  database on each call, so a lower admin cannot get further by posting directly. */
async function gate(perm: keyof Perms): Promise<Act | null> {
  try {
    await requirePerm(perm);
    return null;
  } catch (e) {
    const code = (e as Error).message;
    return { ok: false, message: code === 'forbidden' ? 'مش مسموح لك بالإجراء ده.' : 'لازم تدخل بحساب أدمن.' };
  }
}

export async function addSubject(_prev: Act | null, form: FormData): Promise<Act> {
  const denied = await gate('materials');
  if (denied) return denied;
  const name = String(form.get('name') ?? '').trim();
  const note = String(form.get('note') ?? '').trim();
  if (name.length < 3) return { ok: false, message: 'اسم المادة ٣ حروف على الأقل.' };
  try {
    await createSubject(name, note || null);
    revalidatePath('/manage');
    return { ok: true, message: `اتضافت مادة «${name}».` };
  } catch {
    return { ok: false, message: 'مقدرناش نضيف المادة. جرّب تاني.' };
  }
}

export async function toggleStudent(_prev: Act | null, form: FormData): Promise<Act> {
  const denied = await gate('students');
  if (denied) return denied;
  const id = String(form.get('id') ?? '');
  const active = String(form.get('active') ?? '') === '1';
  const changed = await setStudentActive(id, active).catch(() => 0);
  revalidatePath('/manage/students');
  return changed
    ? { ok: true, message: active ? 'الحساب رجع يشتغل.' : 'الحساب اتوقف، ومش هيقدر يدخل.' }
    : { ok: false, message: 'مفيش حساب بالرقم ده.' };
}

export async function removeStudent(_prev: Act | null, form: FormData): Promise<Act> {
  const denied = await gate('students');
  if (denied) return denied;
  const id = String(form.get('id') ?? '');
  const name = String(form.get('name') ?? '');
  try {
    await deleteStudent(id);
    revalidatePath('/manage/students');
    return { ok: true, message: `اتحذف حساب ${name} وكل محاولاته.` };
  } catch {
    return { ok: false, message: 'مقدرناش نحذف الحساب. جرّب تاني.' };
  }
}

/** Only the top admin turns switches. A lower admin cannot grant himself one. */
export async function savePerms(_prev: Act | null, form: FormData): Promise<Act> {
  const me = await who();
  if (!me || !me.owner) return { ok: false, message: 'الأدمن الأعلى بس هو اللي يظبط الصلاحيات.' };
  const id = String(form.get('id') ?? '');
  if (!id) return { ok: false, message: 'مفيش أدمن محدد.' };
  const next = {
    materials: form.get('materials') === 'on',
    students: form.get('students') === 'on',
    exams: form.get('exams') === 'on',
  };
  await setPerms(id, next);
  revalidatePath('/manage/admins');
  return { ok: true, message: 'الصلاحيات اتحفظت.' };
}

export async function loadPerms(id: string): Promise<Perms> {
  return permsOf(id, false);
}

/** Announcement: the one control that cannot be taken back once it is out, so the
 *  rehearsal path exists and is the default in the UI's copy. */
export async function publishAnnouncementAction(_prev: Act | null, form: FormData): Promise<Act> {
  const me = await who();
  if (!me || !me.owner) return { ok: false, message: 'الإعلان بينشره الأدمن الأعلى بس.' };
  const title = String(form.get('title') ?? '').trim();
  const body = String(form.get('body') ?? '').trim();
  const mode = String(form.get('mode') ?? 'test');
  if (title.length < 3 || body.length < 3) return { ok: false, message: 'اكتب عنوان ورسالة.' };
  try {
    await publishAnnouncement(title, body, mode === 'all');
    revalidatePath('/manage/announce');
    return mode === 'all'
      ? { ok: true, message: 'الإعلان اتنشر وظهر لكل الطلاب.' }
      : { ok: true, message: 'اتعملت مسودة للتجربة، ومش ظاهرة لأي طالب.' };
  } catch {
    return { ok: false, message: 'مقدرناش ننشر الإعلان. جرّب تاني.' };
  }
}

/** Add a lecture, a file or an exam inside a subject. */
export async function addItem(_prev: Act | null, form: FormData): Promise<Act> {
  const denied = await gate('materials');
  if (denied) return denied;
  const kind = String(form.get('kind') ?? '') as 'lesson' | 'exam';
  const subjectId = String(form.get('subject_id') ?? '');
  const title = String(form.get('title') ?? '').trim();
  if (!['lesson', 'exam'].includes(kind) || !subjectId || title.length < 2) {
    return { ok: false, message: 'اكتب اسم صحيح.' };
  }
  try {
    await addItemToSubject(kind, subjectId, title);
    revalidatePath(`/manage/subjects/${subjectId}`);
    const word = kind === 'lesson' ? 'المحاضرة' : 'الاختبار';
    return { ok: true, message: `اتضاف ${word} «${title}».` };
  } catch {
    return { ok: false, message: 'مقدرناش نضيفه. جرّب تاني.' };
  }
}

const MAX_BYTES = 8 * 1024 * 1024;
const ALLOWED = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'image/png',
  'image/jpeg',
];

/** A file: checked here, bytes read here, row written last. */
export async function addFile(_prev: Act | null, form: FormData): Promise<Act> {
  let me;
  try {
    me = await requirePerm('materials');
  } catch (e) {
    const code = (e as Error).message;
    return { ok: false, message: code === 'forbidden' ? 'مش مسموح لك بالإجراء ده.' : 'لازم تدخل بحساب أدمن.' };
  }
  const subjectId = String(form.get('subject_id') ?? '');
  const file = form.get('file');
  if (!subjectId || !(file instanceof File) || file.size === 0) return { ok: false, message: 'اختار ملف الأول.' };
  if (file.size > MAX_BYTES) return { ok: false, message: 'الملف أكبر من ٨ ميجا.' };
  if (!ALLOWED.includes(file.type)) return { ok: false, message: 'النوع ده مش مدعوم. PDF أو Word أو PowerPoint أو صورة.' };
  try {
    const bytes = Buffer.from(await file.arrayBuffer());
    if (bytes.length === 0) return { ok: false, message: 'الملف فاضي.' };
    await addFileToSubject(subjectId, { name: file.name, type: file.type, size: bytes.length, bytes }, me.id);
    revalidatePath(`/manage/subjects/${subjectId}`);
    return { ok: true, message: `اتضاف «${file.name}».` };
  } catch {
    return { ok: false, message: 'مقدرناش نرفع الملف. جرّب تاني.' };
  }
}
