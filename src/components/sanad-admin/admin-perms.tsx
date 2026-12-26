'use client';

import { useActionState } from 'react';
import { savePerms, type Act } from '@/app/manage/actions';
import type { Perms } from '@/lib/manage/perms';

const ROWS: { key: keyof Perms; label: string; hint: string }[] = [
  { key: 'materials', label: 'المواد', hint: 'يضيف مواد، ومحاضرات وملفات وامتحانات جواها' },
  { key: 'students', label: 'الطلاب', hint: 'يشوف الطلاب، ويوقف حساب، ويحذفه' },
  { key: 'exams', label: 'الامتحانات', hint: 'يعمل امتحان، ويصحح إجابات الطلاب' },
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
      <div style={{ width: '100%', marginTop: 14 }}>
        {ROWS.map(({ key, label, hint }) => (
          <label key={key} className="sx-perm">
            <span className="sx-perm-txt">
              <b>{label}</b>
              <span>{hint}</span>
            </span>
            <input type="checkbox" name={key} className="sx-check" defaultChecked={perms[key]} aria-label={label} />
          </label>
        ))}
      </div>
      <button className="sx-btn" type="submit" disabled={busy} style={{ marginTop: 16, width: '100%' }}>
        {busy ? 'بيحفظ…' : 'احفظ الصلاحيات'}
      </button>
      {state ? (
        <p className="sx-meta" style={{ flexBasis: '100%', color: state.ok ? 'var(--sx-jade)' : 'var(--sx-danger)' }}>{state.message}</p>
      ) : null}
    </form>
  );
}
