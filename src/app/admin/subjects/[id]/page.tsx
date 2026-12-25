import { getSessionUser } from '../../../../lib/session';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from '../../../../components/icons/ArrowLeft';
import { ArrowUp } from '../../../../components/icons/ArrowUp';
import { one, q } from '../../../../lib/db';
import { formatBytes, formatDate } from '../../../../lib/format';
import {
  createExam, createLesson, createUnit, deleteExam, deleteLesson, deleteMaterial, deleteSubject, deleteUnit, duplicateExam, moveUnit, updateMaterial, updateSubject, updateUnit, uploadMaterial,
} from '../../../../lib/admin-actions';
import { ACard, AInput, ALabel, APrimary, ASelect, ATextarea, AdminHeading } from '../../../../components/admin-ui';
import { AnimatedDeleteButton } from '../../../../components/animated-delete';
import { MaterialUploader } from '../../../../components/admin/material-uploader';
import { ExplainUpload } from '../../../../components/admin/explain-upload';
import { SafeCard } from '../../../../components/error-boundary';
import { uploadExplain, removeExplain } from '../explain-actions';
import { getExplain } from '../../../../lib/explain';
import { VideoDurationField } from '../../../../components/admin/video-duration-field';
import { subjectIconKeys } from '../../../../components/subject-icon';
import { getExamDefaults } from '../../../../lib/settings';

export const dynamic = 'force-dynamic';

export default async function AdminSubjectPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const me = await getSessionUser();
  const canDelete = me?.admin_scope === 'owner';
  const { id } = await params;
  const { error } = await searchParams;

  const subject = await one<{
    id: string; name_ar: string; name_en: string | null; slug: string; accent: string; icon: string;
    description: string | null; intro: string | null; sort_order: number; is_published: boolean;
  }>(`select id, name_ar, name_en, slug, accent, icon, description, intro, sort_order, is_published
         from commerce.subjects where id::text = $1 or slug = $1 limit 1`, [id]);
  if (!subject) notFound();

  const examDefaults = await getExamDefaults();
  const explain = await getExplain(id).catch(() => null);
  const [units, lessons, materials, exams] = await Promise.all([
    q<{ id: string; title: string }>(`select id, title from commerce.units where subject_id = $1 order by sort_order asc`, [subject.id]),
    q<{ id: string; title: string; unit_id: string | null; video_url: string | null; is_published: boolean }>(
      `select id, title, unit_id, video_url, is_published from commerce.lessons where subject_id = $1 order by sort_order asc, created_at asc`,
      [subject.id],
    ),
    q<{ id: string; title: string; file_name: string; byte_size: number; is_published: boolean; created_at: string; unit_id: string | null; page_count: number | null; download_allowed: boolean; description: string | null }>(
      `select id, title, file_name, byte_size, is_published, created_at::text as created_at, unit_id, page_count, download_allowed, description
         from commerce.materials where subject_id = $1 order by created_at desc`,
      [subject.id],
    ),
    q<{ id: string; title: string; kind: string; is_published: boolean; questions: string }>(
      `select e.id, e.title, e.kind, e.is_published, (select count(*) from commerce.questions q where q.exam_id = e.id)::text as questions
         from commerce.exams e where e.subject_id = $1 order by e.created_at desc`,
      [subject.id],
    ),
  ]);

  return (
    <div className="mx-auto max-w-[1200px]">
      <Link href="/admin/subjects" className="inline-flex items-center gap-1.5 text-[11.5px] text-ivory/45 hover:text-ivory">
        <ArrowLeft className="h-3.5 w-3.5 rotate-180" strokeWidth={1.8} /> كل المواد
      </Link>
      <div className="mt-4">
        <AdminHeading
          title={subject.name_ar}
          subtitle={`${subject.name_en ?? ''} · ${subject.is_published ? 'منشورة للطلاب' : 'مخفية'} · ${lessons.length} محاضرة · ${materials.length} ملخص · ${exams.length} اختبار`}
        />
      </div>

      {error ? (
        <p className="mt-4 rounded-2xl border border-red-400/30 bg-red-500/12 px-3.5 py-2.5 text-[12.5px] leading-7 text-red-800 dark:text-red-200">
          {error === 'size'
            ? 'الملف أكبر من 4 ميجا. اضغطه أو قسّمه.'
            : error === 'unittitle'
              ? 'اسم الوحدة مطلوب.'
              : error === 'dupunit'
                ? 'فيه وحدة بنفس الاسم في المادة دي. غيّر الاسم أو عدّل الوحدة الموجودة.'
                : error === 'unitnotempty'
                  ? 'الوحدة دي فيها محاضرات أو ملخصات. لو حذفتها المحتوى مش بيتمسح، بس بيتشال من الوحدة ويبقى «بدون وحدة». علّم على «تأكيد» جنب زرار الحذف لو ده اللي عايزه.'
                  : error === 'unitmissing'
                    ? 'الوحدة دي مش موجودة (يمكن اتحذفت من تاب تاني).'
                    : error === 'corrupt'
                      ? 'الملف مقطوع أو تالف — بدايته PDF بس نهايته ناقصة. جرّب تحمّله تاني أو تعمله Export من جديد.'
                      : error === 'pages'
                        ? 'عدد الصفحات لازم يكون بين 1 و5000.'
                        : error === 'materialtitle'
                          ? 'عنوان الملخص مطلوب.'
                          : error === 'materialmissing'
                            ? 'الملف ده مش موجود (يمكن اتحذف من تاب تاني).'
                            : error === 'examhasattempts'
                      ? 'الاختبار ده فيه محاولات طلبة، ومينفعش يتمسح من غير تأكيد. علّم على «تأكيد» جنب زرار الحذف لو متأكد — الحذف بيمسح المحاولات والنتايج معاه.'
                      : error === 'exammissing'
                        ? 'الاختبار ده مش موجود (يمكن اتحذف من تاب تاني).'
                    : 'الملف لازم يكون PDF صحيح.'}
        </p>
      ) : null}

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          <ACard title="المحاضرات" subtitle="الفيديو يكون رابط يوتيوب/فيميو أو ملف مباشر، والحفظ التلقائي لموضع المشاهدة بيشتغل مع يوتيوب.">
            <ul className="space-y-1">
              {lessons.map((l) => (
                <li key={l.id} className="flex items-center justify-between gap-3 py-2">
                  <span className="min-w-0">
                    <span className="block truncate text-[12.5px] text-ivory/80">{l.title}</span>
                    <span className="num block text-[10px] text-ivory/35">
                      {l.video_url ? 'فيديو مضاف' : 'من غير فيديو'}
                      {l.is_published ? '' : ' · مخفية'}
                    </span>
                  </span>
                  {canDelete ? (
  <AnimatedDeleteButton
                      action={deleteLesson}
                      payload={{ id: l.id, subjectId: subject.id }}
                      label="حذف المحاضرة"
                    />
) : null}
                </li>
              ))}
              {lessons.length === 0 ? <li className="py-2 text-[12px] text-ivory/40">لا توجد محاضرات بعد.</li> : null}
            </ul>
            <form action={createLesson} className="mt-4 space-y-2  pt-4">
              <input type="hidden" name="subjectId" value={subject.id} />
              <div>
                <ALabel>عنوان المحاضرة</ALabel>
                <AInput name="title" required maxLength={200} />
              </div>
              <div>
                <ALabel hint="يوتيوب / فيميو / mp4">رابط الفيديو</ALabel>
                <AInput name="videoUrl" dir="ltr" placeholder="https://youtu.be/..." />
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <ALabel hint="اختياري">وصف</ALabel>
                  <AInput name="description" maxLength={1000} />
                </div>
                <VideoDurationField />
              </div>
              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 text-[11.5px] text-ivory/60">
                  <input type="checkbox" name="isPublished" defaultChecked className="accent-[#2C48E9]" /> منشورة
                </label>
                <APrimary>إضافة المحاضرة</APrimary>
              </div>
            </form>
          </ACard>

          <ACard title="الملخصات (PDF)" subtitle="الملف بيترفع على أجزاء، فيقبل لحد 80 ميجا، ويُتحقق من نوعه قبل الحفظ.">
            <ul className="space-y-1">
              {materials.map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-3 py-2">
                  <span className="min-w-0">
                    <span className="block truncate text-[12.5px] text-ivory/80">{m.title}</span>
                    <span className="num block text-[10px] text-ivory/35">{m.file_name} · {formatBytes(m.byte_size)} · {formatDate(m.created_at)}{m.is_published ? '' : ' · مخفي'}</span>
                  </span>
                  <div className="flex shrink-0 items-center gap-1">
                    <form action={updateMaterial} className="flex items-end gap-1">
                      <input type="hidden" name="id" value={m.id} />
                      <input type="hidden" name="subjectId" value={subject.id} />
                      <input type="hidden" name="title" value={m.title} />
                      <input type="hidden" name="description" value={m.description ?? ''} />
                      <input type="hidden" name="unitId" value={m.unit_id ?? ''} />
                      <input type="hidden" name="pageCount" value={m.page_count ?? ''} />
                      {m.download_allowed ? <input type="hidden" name="downloadAllowed" value="on" /> : null}
                      <label className="flex items-center gap-1 text-[10px] text-ivory/45">
                        <input type="checkbox" name="isPublished" value="on" defaultChecked={m.is_published} className="h-3 w-3 accent-lime" />
                        منشور
                      </label>
                      <button type="submit" className="inline-flex h-8 items-center rounded-full border border-ivory/15 px-2.5 text-[10.5px] text-ivory/70 hover:border-lime">
                        {m.is_published ? 'إخفاء' : 'نشر'}
                      </button>
                    </form>
                    {canDelete ? (
  <AnimatedDeleteButton
                        action={deleteMaterial}
                        payload={{ id: m.id, subjectId: subject.id }}
                        label="حذف الملخص"
                      />
) : null}
                  </div>
                </li>
              ))}
              {materials.length === 0 ? <li className="py-2 text-[12px] text-ivory/40">لا توجد ملفات بعد.</li> : null}
            </ul>
            <MaterialUploader subjectId={subject.id} units={units.map((u) => ({ id: u.id, title: u.title }))} />
          </ACard>

          <ACard title="أسئلة جاهزة؟" subtitle="استيراد ملف الأسئلة بقى من صفحة الاختبار نفسها — مكان واحد، ومش هتلاقي الاستيراد في مكانين.">
            <Link
              href={`/admin/exams?subject=${subject.id}`}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-ivory/15 px-4 text-[12px] text-ivory/80 transition-colors hover:border-lavender/40 hover:text-ivory"
            >
              روح لاختبارات المادة واستورد الأسئلة
            </Link>
          </ACard>

          <ACard title="الشرح" subtitle="ملف JSON فيه فصول وأفكار المادة — الطالب بيقراه في قسم «الشرح».">
            <ExplainUpload
              subjectId={subject.id}
              current={explain ? { name: explain.name, ideas: explain.ideas.length, chapters: new Set(explain.ideas.map((i) => i.chapter)).size } : null}
              upload={uploadExplain}
              remove={removeExplain}
            />
          </ACard>

          <ACard title="بيانات المادة">
            <form action={updateSubject} className="space-y-3">
              <input type="hidden" name="id" value={subject.id} />
              <div>
                <ALabel>الاسم (عربي)</ALabel>
                <AInput name="nameAr" defaultValue={subject.name_ar} required maxLength={120} />
              </div>
              <div>
                <ALabel>الاسم (إنجليزي)</ALabel>
                <AInput name="nameEn" defaultValue={subject.name_en ?? ''} dir="ltr" maxLength={120} />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <ALabel>الأيقونة</ALabel>
                  <ASelect name="icon" defaultValue={subject.icon}>
                    {subjectIconKeys.map((k) => (
                      <option key={k} value={k}>{k}</option>
                    ))}
                  </ASelect>
                </div>
                <div>
                  <ALabel>اللون</ALabel>
                  <AInput name="accent" type="color" defaultValue={subject.accent} className="h-10 px-1" />
                </div>
              </div>
              <div>
                <ALabel>وصف مختصر</ALabel>
                <AInput name="description" defaultValue={subject.description ?? ''} maxLength={400} />
              </div>
              <div>
                <ALabel>المقدمة</ALabel>
                <ATextarea name="intro" rows={4} defaultValue={subject.intro ?? ''} maxLength={2000} />
              </div>
              <div>
                <ALabel>الترتيب</ALabel>
                <AInput name="sortOrder" type="number" defaultValue={subject.sort_order} />
              </div>
              <label className="flex items-center gap-2 text-[11.5px] text-ivory/60">
                <input type="checkbox" name="isPublished" defaultChecked={subject.is_published} className="accent-[#2C48E9]" /> منشورة للطلاب
              </label>
              <APrimary className="w-full">حفظ التعديلات</APrimary>
            </form>
          </ACard>

          <ACard title="منطقة خطر">
            <p className="mb-3 text-[11.5px] leading-6 text-ivory/45">حذف المادة بيمسح كل وحداتها ومحاضراتها وملخصاتها واختباراتها.</p>
            {canDelete ? (
  <AnimatedDeleteButton
                action={deleteSubject}
                payload={{ id: subject.id }}
                label="حذف المادة"
              />
) : null}
          </ACard>
        </div>
      </div>
    </div>
  );
}
