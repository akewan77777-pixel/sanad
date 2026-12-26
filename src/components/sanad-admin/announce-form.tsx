'use client';

import { useActionState } from 'react';
import { publishAnnouncementAction, type Act } from '@/app/manage/actions';

/**
 * One message. Two buttons, and they mean different things: the first publishes a
 * draft only the test account can see, the second is the one that reaches everyone.
 */
export function AnnounceForm() {
  const [state, action, busy] = useActionState<Act | null, FormData>(publishAnnouncementAction, null);
  return (
    <form action={action} className="sx-panel" style={{ padding: 16 }}>
      <label className="sx-meta" htmlFor="a-title">العنوان</label>
      <div className="sx-field">
        <input id="a-title" name="title" className="sx-input" placeholder="عنوان قصير" required minLength={3} />
      </div>
      <label className="sx-meta mt-3 block" htmlFor="a-body">الرسالة</label>
      <div className="sx-field">
        <textarea id="a-body" name="body" className="sx-area" placeholder="اكتب الإعلان زي ما هيظهر للطالب." required minLength={3} />
      </div>

      <button className="sx-btn block mt-4" type="submit" name="mode" value="all" disabled={busy}>
        {busy ? 'بيتنشر…' : 'انشر للكل'}
      </button>
      <button className="sx-btn ghost block mt-2" type="submit" name="mode" value="test" disabled={busy}>
        جرّب على حساب واحد الأول
      </button>
      <p className="sx-meta mt-3" style={{ textAlign: 'center' }}>
        التجربة بتعمل مسودة مش منشورة، مش بتوصل لحد.
      </p>
      {state ? (
        <p className="sx-meta mt-2" style={{ textAlign: 'center', color: state.ok ? 'var(--sx-jade)' : 'var(--sx-danger)' }}>{state.message}</p>
      ) : null}
    </form>
  );
}
