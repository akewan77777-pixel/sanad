import { requireOwner } from '../../../lib/session';
import { q } from '../../../lib/db';
import { formatDateTime } from '../../../lib/format';
import { createAnnouncement, deleteAnnouncement, emailStudents, updateAnnouncement } from '../../../lib/admin-actions';
import { ACard, AInput, ALabel, APrimary, ASelect, ATextarea, AdminHeading } from '../../../components/admin-ui';
import { AnimatedDeleteButton } from '../../../components/animated-delete';
import { AImageField } from '../../../components/admin-image-field';

export const dynamic = 'force-dynamic';

export default async function AdminAnnouncements() {
  await requireOwner();
  const [rows, subjects] = await Promise.all([
    q<{ id: string; title: string; body: string; pinned: boolean; publish_at: string; subject_name: string | null; has_image: boolean; subject_id: string | null; image_url: string | null }>(
      `select a.id, a.title, a.body, a.pinned, a.publish_at::text as publish_at, (a.image_data is not null) as has_image,
              a.subject_id, a.image_url, s.name_ar as subject_name
         from commerce.announcements a left join commerce.subjects s on s.id = a.subject_id
        order by a.pinned desc, a.publish_at desc`,
    ),
    q<{ id: string; name_ar: string }>(`select id, name_ar from commerce.subjects order by sort_order asc`),
  ]);

  return (
    <div className="mx-auto max-w-[1100px]">
      <AdminHeading title="الإعلانات" subtitle="الإعلان بيظهر في الصفحة الرئيسية للطلاب حسب موعد النشر." />
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div>
          {rows.length === 0 ? (
            <p className="glass-soft rounded-[22px] px-5 py-8 text-[12.5px] text-ivory/55">لا توجد إعلانات بعد.</p>
          ) : (
            <ul className="space-y-1">
              {rows.map((a) => (
                <li key={a.id} className="py-4">
                  <div className="flex items-start justify-between gap-3">
                    {a.has_image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={`/api/announcements/${a.id}/image`} alt="" className="h-11 w-11 shrink-0 rounded-xl object-cover" loading="lazy" decoding="async" />
                    ) : null}
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 text-[13px] text-ivory">
                        {a.pinned ? <span className="text-[10px] text-lime-ink">مثبّت</span> : null}
                        {a.title}
                      </p>
                      <p className="mt-1 line-clamp-2 text-[11.5px] leading-6 text-ivory/50">{a.body}</p>
                      <p className="num mt-1 text-[10px] text-ivory/35">
                        {a.subject_name ?? 'لكل الطلاب'} · {formatDateTime(a.publish_at)}
                      </p>
                    </div>
                    <AnimatedDeleteButton
                      action={deleteAnnouncement}
                      payload={{ id: a.id }}
                      label="حذف الإعلان"
                    />
                  </div>

                  <details className="group mt-2">
                    <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 text-[11.5px] text-ivory/45 transition-colors hover:text-ivory">
                      تعديل الإعلان
                    </summary>
                    <form action={updateAnnouncement} className="glass-soft mt-2 space-y-2.5 rounded-[20px] p-3.5">
                      <input type="hidden" name="id" value={a.id} />
                      <div>
                        <ALabel>العنوان</ALabel>
                        <AInput name="title" defaultValue={a.title} required maxLength={200} />
                      </div>
                      <div>
                        <ALabel>النص</ALabel>
                        <ATextarea name="body" defaultValue={a.body} rows={4} required maxLength={4000} />
                      </div>
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <div>
                          <ALabel hint="اختياري">المادة المرتبطة</ALabel>
                          <ASelect name="subjectId" defaultValue={a.subject_id ?? ''}>
                            <option value="">كل الطلاب</option>
                            {subjects.map((s) => (
                              <option key={s.id} value={s.id}>{s.name_ar}</option>
                            ))}
                          </ASelect>
                        </div>
                        <div>
                          <ALabel hint="فارغ = زي ما هو">موعد النشر</ALabel>
                          <AInput name="publishAt" type="datetime-local" />
                        </div>
                      </div>
                      <div>
                        <ALabel hint={a.has_image ? 'صورة جديدة تحل محل القديمة' : 'اختياري'}>صورة الإعلان</ALabel>
                        <AImageField name="image" />
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-4">
                          <label className="flex items-center gap-2 text-[11.5px] text-ivory/60">
                            <input type="checkbox" name="pinned" defaultChecked={a.pinned} className="accent-[#2C48E9]" /> تثبيت
                          </label>
                          {a.has_image ? (
                            <label className="flex items-center gap-2 text-[11.5px] text-ivory/60">
                              <input type="checkbox" name="dropImage" className="accent-[#2C48E9]" /> شيل الصورة
                            </label>
                          ) : null}
                        </div>
                        <APrimary>حفظ التعديل</APrimary>
                      </div>
                    </form>
                  </details>
                </li>
              ))}
            </ul>
          )}
        </div>

        <ACard title="ابعت إيميل للطلاب" subtitle="بيتبعت لكل طالب عنده إيميل مسجّل. الحد ٣٠٠ إيميل في اليوم من الخطة المجانية.">
          <form action={emailStudents} className="space-y-3">
            <div>
              <ALabel>عنوان الإيميل</ALabel>
              <AInput name="subject" required maxLength={160} />
            </div>
            <div>
              <ALabel>نص الرسالة</ALabel>
              <ATextarea name="body" rows={5} required maxLength={4000} />
            </div>
            <APrimary>ابعت</APrimary>
          </form>
        </ACard>

        <ACard title="إعلان جديد">
          <form action={createAnnouncement} className="space-y-3">
            <div>
              <ALabel>العنوان</ALabel>
              <AInput name="title" required maxLength={200} />
            </div>
            <div>
              <ALabel>النص</ALabel>
              <ATextarea name="body" rows={5} required maxLength={4000} />
            </div>
            <div>
              <ALabel hint="اختياري">المادة المرتبطة</ALabel>
              <ASelect name="subjectId" defaultValue="">
                <option value="">كل الطلاب</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>{s.name_ar}</option>
                ))}
              </ASelect>
            </div>
            <div>
              <ALabel hint="من جهازك مباشرة">صورة الإعلان</ALabel>
              <AImageField name="image" />
            </div>
            <div>
              <ALabel hint="فارغ = الآن">موعد النشر</ALabel>
              <AInput name="publishAt" type="datetime-local" />
            </div>
            <label className="flex items-center gap-2 text-[11.5px] text-ivory/60">
              <input type="checkbox" name="pinned" className="accent-[#2C48E9]" /> تثبيت الإعلان
            </label>
            <APrimary className="w-full">نشر الإعلان</APrimary>
          </form>
        </ACard>
      </div>
    </div>
  );
}
