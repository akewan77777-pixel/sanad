import { guardManage } from '@/lib/manage/guard';
import { AdminShell } from '@/components/sanad-admin/shell';
import { StudentRow } from '@/components/sanad-admin/student-row';
import { listStudents } from '@/lib/manage/data';
import { ar } from '@/lib/manage/ar';

export const dynamic = 'force-dynamic';

/** الطلاب — who is here, and the two actions that matter. */
export default async function Page() {
  await guardManage();
  const students = await listStudents();
  return (
    <AdminShell active="الطلاب">
      <h1 className="sx-title">الطلاب</h1>
      <p className="sx-sub">كل حساب سجّل بنفسه. تعطيل الحساب بيمنع الدخول، والحذف بيشيل بياناته معاه.</p>

      <div className="sx-section">
        <p className="sx-label">الحسابات ({ar(students.length)})</p>
        <div className="sx-panel mt-2">
          {students.length === 0 ? (
            <div className="sx-empty"><p>مفيش طلاب لسه. أول ما حد يسجّل من التطبيق هيظهر هنا باسمه ورقمه.</p></div>
          ) : (
            students.map((s) => (
              <StudentRow key={s.id} id={s.id} name={s.name} handle={s.handle} active={s.is_active} created={s.created_at} />
            ))
          )}
        </div>
      </div>
    </AdminShell>
  );
}
