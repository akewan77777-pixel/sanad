import Link from 'next/link';
import { ArrowLeft } from '../../../components/icons/ArrowLeft';
import { q } from '../../../lib/db';
import { ExamsList } from '../../../components/admin/exams-list';
import { Collapsible } from '../../../components/admin/collapsible';
import { requireAdmin } from '../../../lib/session';
import { AdminHeading, AInput, ALabel, APrimary, ASelect } from '../../../components/admin-ui';
import { createExam, undoDeleteExam } from '../../../lib/admin-actions';
import { examStatus, statusToneClass } from '../../../lib/exam-status';
import { formatDate } from '../../../lib/format';

export const dynamic = 'force-dynamic';

export default async function AdminExams({ searchParams }: { searchParams: Promise<{ subject?: string; deleted?: string }> }) {
  const me = await requireAdmin();
  const canDelete = me.admin_scope === 'owner';
  const { subject: subjectFilter = '', deleted = '' } = await searchParams;
  const kindLabel: Record<string, string> = { mcq: 'اختيار من متعدد', true_false: 'صح / خطأ', essay: 'مقالي', mixed: 'مختلط' };

const rows = await q<{
    id: string; title: string; kind: string; is_published: boolean; subject_name: string;
    questions: string; attempts: string; attempts_all: string; pending: string; graded: string; created_at: string;
  }>(
    `select e.id, e.title, e.kind, e.is_published, s.name_ar as subject_name, e.created_at::text as created_at,
       (select count(*) from commerce.questions q where q.exam_id = e.id)::text as questions,
       (select count(*) from commerce.attempts a where a.exam_id = e.id and a.status <> 'in_progress')::text as attempts,
       (select count(*) from commerce.attempts a where a.exam_id = e.id)::text as attempts_all,
       (select count(*) from commerce.attempts a
                where a.exam_id = e.id and a.status = 'submitted'
                  and exists (select 1 from commerce.answers an
                                join commerce.questions qq on qq.id = an.question_id and qq.kind = 'essay'
                               where an.attempt_id = a.id and an.points_awarded is null))::text as pending,
       (select count(*) from commerce.attempts a where a.exam_id = e.id and a.status = 'graded')::text as graded
     from commerce.exams e join commerce.subjects s on s.id = e.subject_id
     where ($1 = '' or e.subject_id::text = $1)
     order by e.created_at desc`,
    [subjectFilter],
  );

  const subjects = await q<{ id: string; name_ar: string; n: string }>(
    `select s.id, s.name_ar, (select count(*) from commerce.exams e where e.subject_id = s.id)::text as n
       from commerce.subjects s order by s.sort_order asc, s.name_ar asc`,
  );

  return (
    <div className="mx-auto max-w-[1100px]">
      <AdminHeading title="الاختبارات" subtitle="كل الاختبارات في كل المواد." />

      {deleted ? (
        <div className="mb-3 flex flex-wrap items-center gap-3 rounded-[20px] border border-lime/35 bg-lime/10 px-4 py-3">
          <p className="flex-1 text-[12.5px] text-ivory/85">تم حذف الاختبار. لو ده بالغلط تقدر ترجّعه بكل أسئلته.</p>
          <form action={undoDeleteExam}>
            <input type="hidden" name="trash" value={deleted} />
            <input type="hidden" name="back" value="/admin/exams" />
            <button type="submit" className="h-11 rounded-full bg-lime px-5 text-[12.5px] font-bold text-obsidian">
              تراجع
            </button>
          </form>
          <Link href="/admin/exams" className="inline-flex h-11 items-center rounded-full border border-ivory/15 px-4 text-[12px] text-ivory/60">
            تجاهل
          </Link>
        </div>
      ) : null}

      <div className="mb-4">
        <Collapsible title="اختبار جديد" hint="اختار المادة واكتب العنوان — الباقي تعدّله بعدين.">
        {subjects.length === 0 ? (
          <div className="mt-3 rounded-2xl bg-tint/[0.05] px-3.5 py-3">
            <p className="text-[12px] leading-6 text-ivory/70">مفيش مواد — أضف مادة الأول، وبعدها الاختبار بيتعمل جواها.</p>
            <Link
              href="/admin/subjects"
              className="mt-2 inline-flex h-9 items-center rounded-full bg-lavender px-4 text-[11.5px] font-semibold text-white"
            >
              روح لصفحة المواد
            </Link>
          </div>
        ) : (
          <form action={createExam} className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1.4fr_auto] sm:items-end">
            <div>
              <ALabel>المادة</ALabel>
              <ASelect name="subjectId" required defaultValue={subjects[0]?.id ?? ''}>
                {subjects.map((s2) => (
                  <option key={s2.id} value={s2.id} className="bg-obsidian">
                    {s2.name_ar}
                  </option>
                ))}
              </ASelect>
            </div>
            <div>
              <ALabel>عنوان الاختبار</ALabel>
              <AInput name="title" required maxLength={200} placeholder="مثال: مراجعة الفصل الأول" />
            </div>
            <APrimary className="justify-center">اختبار جديد</APrimary>
          </form>
        )}
        </Collapsible>
      </div>
      <div className="no-scrollbar -mx-1 mb-4 flex gap-1.5 overflow-x-auto px-1">
        <Link
          href="/admin/exams"
          className={`inline-flex h-8 shrink-0 items-center rounded-full border px-3 text-[11px] transition-colors ${
            subjectFilter === '' ? 'border-lime/40 bg-lime/15 text-ivory' : 'border-ivory/10 bg-tint/[0.04] text-ivory/55'
          }`}
        >
          كل المواد
        </Link>
        {subjects.map((s2) => (
          <Link
            key={s2.id}
            href={`/admin/exams?subject=${s2.id}`}
            className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[11px] transition-colors ${
              subjectFilter === s2.id ? 'border-lime/40 bg-lime/15 text-ivory' : 'border-ivory/10 bg-tint/[0.04] text-ivory/55'
            }`}
          >
            {s2.name_ar}
            <span className="num text-[9.5px] text-ivory/35">{s2.n}</span>
          </Link>
        ))}
      </div>

      {rows.length === 0 ? (
        <p className="mt-6 glass-soft rounded-[22px] px-5 py-8 text-[12.5px] text-ivory/55">
          لا توجد اختبارات بعد. افتح مادة من «المواد والمناهج» وأنشئ اختبارًا من هناك.
        </p>
      ) : (
        <div className="mt-4"><ExamsList
          canDelete={canDelete}
          back="/admin/exams"
          rows={rows.map((e) => {
            const st = examStatus({
              is_published: e.is_published,
              questions: Number(e.questions),
              attempts: Number(e.attempts),
              pending: Number(e.pending),
              graded: Number(e.graded),
            });
            return {
              id: e.id,
              title: e.title,
              subject_name: e.subject_name,
              kind_label: kindLabel[e.kind] ?? e.kind,
              is_published: e.is_published,
              questions: e.questions,
              attempts_all: e.attempts_all,
              graded: e.graded,
              created: formatDate(e.created_at),
              status_label: st.label,
              status_class: statusToneClass[st.tone],
            };
          })}
        /></div>
      )}
    </div>
  );
}
