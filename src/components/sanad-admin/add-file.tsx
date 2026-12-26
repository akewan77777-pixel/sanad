'use client';

import { useActionState, useState } from 'react';
import { addFile, type Act } from '@/app/manage/actions';
import { ar } from '@/lib/manage/ar';

const MAX = 8 * 1024 * 1024;

/** A real file: the bytes are read here only to show the size back, and the
 *  server reads them again from the same form before it writes the row. */
export function AddFile({ subjectId }: { subjectId: string }) {
  const [state, action, busy] = useActionState<Act | null, FormData>(addFile, null);
  const [picked, setPicked] = useState<{ name: string; size: number } | null>(null);
  const tooBig = !!picked && picked.size > MAX;
  const mb = (n: number) => ar(String(Math.round((n / 1024 / 1024) * 10) / 10));

  return (
    <form action={action} className="sx-panel mt-2" style={{ padding: 16 }}>
      <input type="hidden" name="subject_id" value={subjectId} />
      <label className="sx-meta" htmlFor="add-file">ملف جديد</label>
      <label className="sx-drop" htmlFor="add-file">
        <input
          id="add-file"
          name="file"
          type="file"
          accept=".pdf,.doc,.docx,.ppt,.pptx,.png,.jpg,.jpeg"
          required
          onChange={(e) => {
            const f = e.target.files?.[0];
            setPicked(f ? { name: f.name, size: f.size } : null);
          }}
        />
        <span className="sx-drop-name">{picked ? picked.name : 'اختار ملف'}</span>
        <span className="sx-meta">
          {picked
            ? picked.size < 1024 * 1024
              ? `${ar(String(Math.max(1, Math.round(picked.size / 1024))))} كيلو`
              : `${mb(picked.size)} ميجا`
            : 'PDF أو Word أو PowerPoint أو صورة — ٨ ميجا كحد أقصى'}
        </span>
      </label>
      <button className="sx-btn block mt-3" type="submit" disabled={busy}>
        {busy ? 'بيرفع…' : 'أضف الملف'}
      </button>
      {tooBig ? <p className="sx-meta mt-2" style={{ textAlign: 'center', color: 'var(--sx-danger)' }}>الملف أكبر من ٨ ميجا.</p> : null}
      {state ? (
        <p className="sx-meta mt-2" style={{ textAlign: 'center', color: state.ok ? 'var(--sx-jade)' : 'var(--sx-danger)' }}>{state.message}</p>
      ) : null}
    </form>
  );
}
