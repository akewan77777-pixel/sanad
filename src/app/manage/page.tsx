import { guardManage } from '@/lib/manage/guard';
import { AdminShell } from '@/components/sanad-admin/shell';
import { AddSubject } from '@/components/sanad-admin/add-subject';
import { SignupsChart } from '@/components/sanad-admin/signups-chart';
import { listSubjects, signupsPerDay } from '@/lib/manage/data';
import { ar } from '@/lib/manage/ar';

export const dynamic = 'force-dynamic';

/** المواد — the list, and the one action that matters: a new subject. */
export default async function Page({ searchParams }: { searchParams: Promise<{ v?: string }> }) {
  await guardManage();
  const { v } = await searchParams;
  const variant = v === 'a' || v === 'b' ? v : undefined;
  const [subjects, signups] = await Promise.all([listSubjects(), signupsPerDay(14)]);
  return (
    <AdminShell active="المواد" variant={variant}>
      <h1 className="sx-title">المواد</h1>
      <p className="sx-sub">كل مادة فيها محاضراتها وملفاتها واختباراتها. افتح مادة عشان تضيف فيها.</p>

      <div className="sx-section">
        <SignupsChart days={signups} />
      </div>

      <div className="sx-section">
        <p className="sx-label">المواد ({ar(subjects.length)})</p>
        <div className="sx-panel mt-2">
          {subjects.length === 0 ? (
            <div className="sx-empty"><p>مفيش مواد لسه. أول مادة تتضاف من هنا هي اللي هتفتح للتطبيق.</p></div>
          ) : (
            subjects.map((s) => (
              <div key={s.id} className="sx-row">
                <div className="grow">
                  <p className="sx-name">{s.name}</p>
                  <p className="sx-meta">{ar(s.lectures)} محاضرة · {ar(s.files)} ملف · {ar(s.exams)} اختبار</p>
                </div>
                <span className="sx-meta">{s.is_published ? 'منشورة' : 'مسودة'}</span>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="sx-section">
        <p className="sx-label">مادة جديدة</p>
        <AddSubject />
      </div>
    </AdminShell>
  );
}
