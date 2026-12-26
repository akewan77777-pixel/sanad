'use client';

import { useActionState } from 'react';
import { addItem, type Act } from '@/app/manage/actions';

/** One field, one button, one row afterwards. Same shape for a lecture, a file or an exam. */
export function AddItem({ subjectId, kind, label, placeholder, button }: { subjectId: string; kind: 'lesson' | 'material' | 'exam'; label: string; placeholder: string; button: string }) {
  const [state, action, busy] = useActionState<Act | null, FormData>(addItem, null);
  return (
    <form action={action} className="sx-panel mt-2" style={{ padding: 16 }}>
      <input type="hidden" name="subject_id" value={subjectId} />
      <input type="hidden" name="kind" value={kind} />
      <label className="sx-meta" htmlFor={`add-${kind}`}>{label}</label>
      <div className="sx-field">
        <input id={`add-${kind}`} name="title" className="sx-input" placeholder={placeholder} required minLength={2} />
      </div>
      <button className="sx-btn block mt-3" type="submit" disabled={busy}>{busy ? 'بيضيف…' : button}</button>
      {state ? (
        <p className="sx-meta mt-2" style={{ textAlign: 'center', color: state.ok ? 'var(--sx-jade)' : 'var(--sx-danger)' }}>{state.message}</p>
      ) : null}
    </form>
  );
}
