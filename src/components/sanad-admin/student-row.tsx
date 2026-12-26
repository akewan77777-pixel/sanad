'use client';

import { useActionState } from 'react';
import { toggleStudent, removeStudent, type Act } from '@/app/manage/actions';
import { arDate } from '@/lib/manage/ar';

/** One student: the two things an owner actually does to an account. */
export function StudentRow({ id, name, handle, active, created }: { id: string; name: string; handle: string; active: boolean; created: string }) {
  const [toggleState, toggle, toggling] = useActionState<Act | null, FormData>(toggleStudent, null);
  const [removeState, remove, removing] = useActionState<Act | null, FormData>(removeStudent, null);

  return (
    <div className="sx-row" style={{ flexWrap: 'wrap' }}>
      <span className={active ? 'sx-dot' : 'sx-dot off'} aria-hidden />
      <div className="grow">
        <p className="sx-name">{name}</p>
        <p className="sx-meta">{handle} · {active ? 'شغّال' : 'موقوف'} · {arDate(created)}</p>
        {toggleState ? (
          <p className="sx-meta" style={{ color: toggleState.ok ? 'var(--sx-jade)' : 'var(--sx-danger)' }}>{toggleState.message}</p>
        ) : null}
        {removeState ? (
          <p className="sx-meta" style={{ color: removeState.ok ? 'var(--sx-jade)' : 'var(--sx-danger)' }}>{removeState.message}</p>
        ) : null}
      </div>
      <form action={toggle}>
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="active" value={active ? '0' : '1'} />
        <button className="sx-btn quiet" type="submit" disabled={toggling}>{active ? 'تعطيل' : 'تشغيل'}</button>
      </form>
      <form action={remove}>
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="name" value={name} />
        <button className="sx-btn danger" type="submit" disabled={removing}>{removing ? 'بيحذف…' : 'حذف'}</button>
      </form>
    </div>
  );
}
