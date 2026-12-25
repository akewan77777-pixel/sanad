import Link from 'next/link';
import { ArrowLeft } from '../../../components/icons/ArrowLeft';
import { q } from '../../../lib/db';
import { createSubject } from '../../../lib/admin-actions';
import { ACard, AInput, ALabel, APrimary, ASelect, ATextarea, AdminHeading } from '../../../components/admin-ui';
import { subjectIconKeys } from '../../../components/subject-icon';
import { RowActions } from '../../../components/admin/row-actions';
import { Collapsible } from '../../../components/admin/collapsible';
import { requireAdmin } from '../../../lib/session';

export const dynamic = 'force-dynamic';

export default async function AdminSubjects() {
  const me = await requireAdmin();
  const canDelete = me.admin_scope === 'owner';
  const rows = await q<{ id: string; name_ar: string; name_en: string | null; is_published: boolean; lessons: string; materials: string; exams: string; accent: string }>(
    `select s.id, s.name_ar, s.name_en, s.is_published, s.accent,
       (select count(*) from commerce.lessons l where l.subject_id = s.id)::text as lessons,
       (select count(*) from commerce.materials m where m.subject_id = s.id)::text as materials,
       (select count(*) from commerce.exams e where e.subject_id = s.id)::text as exams
     from commerce.subjects s order by s.sort_order asc, s.created_at asc`,
  );

  return (
    <div className="mx-auto max-w-[1200px]">
      <AdminHeading title="المواد والمناهج" subtitle="كل المواد — افتح المادة تدير محتواها." />

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div>
          {rows.length === 0 ? (
            <p className="glass-soft rounded-[22px] px-5 py-8 text-[12.5px] text-ivory/55">
              لا توجد مواد بعد. ابدأ من النموذج المجاور — لا توجد أسماء مبدئية، وكل مادة تحددها أنت.
            </p>
          ) : (
            <ul className="mt-4 space-y-2.5">
              {rows.map((s) => (
                <li key={s.id} className="glass gloss relative flex items-center gap-2 overflow-hidden rounded-[22px] px-3.5">
                  <Link href={`/admin/subjects/${s.id}`} className="group flex min-w-0 flex-1 items-center gap-3 py-4">
                    <span className="h-9 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: s.accent }} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="text-[13.5px] text-ivory group-hover:text-lime-ink">{s.name_ar}</span>
                        {!s.is_published ? <span className="rounded border border-ivory/20 px-1.5 text-[10px] text-ivory/50">مخفية</span> : null}
                      </span>
                      <span className="num mt-0.5 block text-[10.5px] text-ivory/45">
                        {s.name_en ? `${s.name_en} · ` : ''}{s.lessons} محاضرة · {s.materials} ملخص · {s.exams} اختبار
                      </span>
                    </span>
                    <ArrowLeft className="h-3.5 w-3.5 text-ivory/25 transition-transform group-hover:-translate-x-0.5" strokeWidth={1.8} />
                  </Link>
                  <RowActions kind="subject" id={s.id} published={s.is_published} canDelete={canDelete} />
                </li>
              ))}
            </ul>
          )}
        </div>

        <Collapsible title="مادة جديدة" hint="الاسم والوصف بس — الباقي اختياري.">
          <form action={createSubject} className="space-y-3">
            <div>
              <ALabel>اسم المادة (عربي)</ALabel>
              <AInput name="nameAr" required maxLength={120} />
            </div>
            <div>
              <ALabel hint="اختياري">الاسم الإنجليزي</ALabel>
              <AInput name="nameEn" maxLength={120} dir="ltr" />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <ALabel>الأيقونة</ALabel>
                <ASelect name="icon" defaultValue="book">
                  {subjectIconKeys.map((k) => (
                    <option key={k} value={k}>{k}</option>
                  ))}
                </ASelect>
              </div>
              <div>
                <ALabel>لون المادة</ALabel>
                <AInput name="accent" type="color" defaultValue="#173D35" className="h-10 px-1" />
              </div>
            </div>
            <div>
              <ALabel hint="سطر واحد">وصف مختصر</ALabel>
              <AInput name="description" maxLength={400} />
            </div>
            <div>
              <ALabel hint="اختياري">مقدمة المادة</ALabel>
              <ATextarea name="intro" rows={3} maxLength={2000} />
            </div>
            <div>
              <ALabel hint="الأصغر أولاً">الترتيب</ALabel>
              <AInput name="sortOrder" type="number" defaultValue={0} />
            </div>
            <APrimary className="w-full">إنشاء المادة</APrimary>
          </form>
        </Collapsible>
      </div>
    </div>
  );
}
