import { guardManage } from '@/lib/manage/guard';
import { AdminShell } from '@/components/sanad-admin/shell';
import { AddItem } from '@/components/sanad-admin/add-item';
import { AddFile } from '@/components/sanad-admin/add-file';
import { getSubject, listLessons, listExams, listMaterials } from '@/lib/manage/data';
import { ar } from '@/lib/manage/ar';

export const dynamic = 'force-dynamic';

/** A subject, opened: what is inside it, and the three things you add to one. */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await guardManage();
  const { id } = await params;
  const subject = await getSubject(id);
  if (!subject) {
    return (
      <AdminShell active="المواد">
        <h1 className="sx-title">مادة مش موجودة</h1>
        <p className="sx-sub">يمكن اتحذفت. ارجع للمواد.</p>
      </AdminShell>
    );
  }
  const [lessons, files, exams] = await Promise.all([listLessons(id), listMaterials(id), listExams(id)]);

  return (
    <AdminShell active="المواد">
      <h1 className="sx-title">{subject.name}</h1>
      <p className="sx-sub">
        محاضرات <span className="sx-num">{ar(lessons.length)}</span> · ملفات{' '}
        <span className="sx-num">{ar(files.length)}</span> · اختبارات <span className="sx-num">{ar(exams.length)}</span>
      </p>

      <div className="sx-section">
        <p className="sx-label">محاضرات</p>
        <div className="sx-panel mt-2">
          {lessons.length === 0 ? (
            <div className="sx-empty"><p>مفيش محاضرات في المادة دي.</p></div>
          ) : (
            lessons.map((l) => (
              <div key={l.id} className="sx-row">
                <div className="grow"><p className="sx-name">{l.title}</p></div>
                <span className="sx-chip">منشورة</span>
              </div>
            ))
          )}
        </div>
        <AddItem subjectId={id} kind="lesson" label="محاضرة جديدة" placeholder="اسم المحاضرة" button="أضف المحاضرة" />
      </div>

      <div className="sx-section">
        <p className="sx-label">ملفات</p>
        <div className="sx-panel mt-2">
          {files.length === 0 ? (
            <div className="sx-empty"><p>مفيش ملفات في المادة دي.</p></div>
          ) : (
            files.map((f) => (
              <div key={f.id} className="sx-row">
                <div className="grow">
                  <p className="sx-name">{f.title}</p>
                  <p className="sx-meta">
                    {f.file_name} · {f.byte_size < 1024 * 1024 ? `${ar(String(Math.max(1, Math.round(f.byte_size / 1024))))} كيلو` : `${ar(String(Math.round((f.byte_size / 1024 / 1024) * 10) / 10))} ميجا`}
                  </p>
                </div>
                <a className="sx-chev" href={`/api/materials/${f.id}/file`} target="_blank" rel="noreferrer">افتح</a>
              </div>
            ))
          )}
        </div>
        <AddFile subjectId={id} />
      </div>

      <div className="sx-section">
        <p className="sx-label">اختبارات</p>
        <div className="sx-panel mt-2">
          {exams.length === 0 ? (
            <div className="sx-empty"><p>مفيش اختبارات في المادة دي.</p></div>
          ) : (
            exams.map((e) => (
              <div key={e.id} className="sx-row">
                <div className="grow"><p className="sx-name">{e.title}</p></div>
                <span className="sx-chip" data-on={e.published ? '1' : '0'}>{e.published ? 'منشور' : 'مسودة'}</span>
              </div>
            ))
          )}
        </div>
        <AddItem subjectId={id} kind="exam" label="اختبار جديد" placeholder="اسم الاختبار" button="أضف الاختبار" />
      </div>
    </AdminShell>
  );
}
