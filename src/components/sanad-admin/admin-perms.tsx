'use client';

import { useActionState } from 'react';
import { savePerms, type Act } from '@/app/manage/actions';
import type { Perms } from '@/lib/manage/perms';

const ROWS: { key: keyof Perms; label: string }[] = [
  { key: 'materials', label: 'المواد' },
  { key: 'students', label: 'الطلاب' },
  { key: 'exams', label: 'الامتحانات' },
];

/** One lower admin, three switches. Saving writes the row the server reads. */
export function AdminPerms({ id, name, handle, perms }: { id: string; name: string; handle: string; perms: Perms }) {
  const [state, action, busy] = useActionState<Act | null, FormData>(savePerms, null);
  return (
    <form action={action} className="sx-row" style={{ flexWrap: 'wrap', alignItems: 'flex-start' }}>
      <input type="hidden" name="id" value={id} />
      <div className="grow" style={{ flexBasis: '100%' }}>
        <p className="sx-name">{name}</p>
        <p className="sx-meta">{handle}</p>
      </div>
      <div style={{ display: 'grid', gap: 10, width: '100%', marginTop: 12 }}>
        {ROWS.map(({ key, label }) => (
          <label key={key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <span className="sx-meta" style={{ margin: 0 }}>{label}</span>
            <input type="checkbox" name={key} defaultChecked={perms[key]} style={{ width: 20, height: 20, accentColor: '#3A5BB8' }} />
          </label>
        ))}
      </div>
      <button className="sx-btn quiet" type="submit" disabled={busy} style={{ marginTop: 12 }}>
        {busy ? 'بيحفظ…' : 'احفظ الصلاحيات'}
      </button>
      {state ? (
        <p className="sx-meta" style={{ flexBasis: '100%', color: state.ok ? 'var(--sx-jade)' : 'var(--sx-danger)' }}>{state.message}</p>
      ) : null}
    </form>
  );
}
