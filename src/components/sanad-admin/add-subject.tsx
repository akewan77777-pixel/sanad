'use client';

import { useActionState } from 'react';
import { addSubject, type Act } from '@/app/manage/actions';

/** The one action on المواد that matters: a subject that actually exists afterwards. */
export function AddSubject() {
  const [state, action, busy] = useActionState<Act | null, FormData>(addSubject, null);
  return (
    <form action={action} className="sx-panel mt-2" style={{ padding: 16 }}>
      <label className="sx-meta" htmlFor="subject-name">اسم المادة</label>
      <div className="sx-field">
        <input id="subject-name" name="name" className="sx-input" placeholder="مثال: الرياضة المالية" required minLength={3} />
      </div>
      <label className="sx-meta mt-3 block" htmlFor="subject-note">سطر واحد يوصفها للطالب</label>
      <div className="sx-field">
        <input id="subject-note" name="note" className="sx-input" placeholder="اختياري" />
      </div>
      <button className="sx-btn block mt-4" type="submit" disabled={busy}>
        {busy ? 'بنضيف…' : 'أضف المادة'}
      </button>
      {state ? (
        <p className="sx-meta mt-3" style={{ textAlign: 'center', color: state.ok ? 'var(--sx-jade)' : 'var(--sx-danger)' }}>
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
