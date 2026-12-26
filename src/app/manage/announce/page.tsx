import { AdminShell } from '@/components/sanad-admin/shell';

/** إعلان — one message, to everyone. */
export default function Page() {
  return (
    <AdminShell active="إعلان">
      <h1 className="sx-title">إعلان</h1>
      <p className="sx-sub">رسالة واحدة توصل لكل الطلاب، وتظهر في التطبيق وفي الإشعارات.</p>

      <div className="sx-section">
        <div className="sx-panel" style={{ padding: 16 }}>
          <label className="sx-meta" htmlFor="a-title">العنوان</label>
          <div className="sx-field">
            <input id="a-title" className="sx-input" placeholder="عنوان قصير" />
          </div>
          <label className="sx-meta mt-3 block" htmlFor="a-body">الرسالة</label>
          <div className="sx-field">
            <textarea id="a-body" className="sx-area" placeholder="اكتب الإعلان زي ما هيظهر للطالب." />
          </div>
          <button className="sx-btn block mt-4" type="button">انشر للكل</button>
          <p className="sx-meta mt-3" style={{ textAlign: 'center' }}>بيوصل مرة واحدة، ومش بيتكرر.</p>
        </div>
      </div>
    </AdminShell>
  );
}
