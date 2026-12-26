import { guardManage } from '@/lib/manage/guard';
import { AdminShell } from '@/components/sanad-admin/shell';
import { AnnounceForm } from '@/components/sanad-admin/announce-form';

/** إعلان — one message, to everyone, and a rehearsal that reaches nobody. */
export default function Page() {
  return (
    <AdminShell active="إعلان">
      <h1 className="sx-title">إعلان</h1>
      <p className="sx-sub">رسالة واحدة توصل لكل الطلاب، وتظهر في التطبيق وفي الإشعارات.</p>

      <div className="sx-section">
        <AnnounceForm />
      </div>
    </AdminShell>
  );
}
