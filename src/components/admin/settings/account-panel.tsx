'use client';

import { useState, useTransition } from 'react';
import { cn } from '../../../lib/utils';
import { changeOwnPasswordAction, signOutEverywhereAction } from '../../../app/admin/settings/actions';

const field =
  'h-11 w-full min-w-0 rounded-2xl bg-tint/[0.06] px-4 text-[13px] text-ivory placeholder:text-ivory/35 focus:bg-tint/[0.09] focus:outline-none';

export function AccountPanel() {
  const [busy, start] = useTransition();
  const [note, setNote] = useState<{ text: string; ok: boolean } | null>(null);
  const [signedOut, setSignedOut] = useState<number | null>(null);

  function submit(fd: FormData) {
    start(async () => {
      const res = await changeOwnPasswordAction(fd);
      setNote({ text: res.message, ok: res.ok });
      if (res.ok) {
        const form = document.getElementById('own-password-form') as HTMLFormElement | null;
        form?.reset();
      }
    });
  }

  return (
    <div>
      <form
        id="own-password-form"
        action={submit}
        className="space-y-2.5"
      >
        <div>
          <label className="mb-1.5 block text-[11.5px] text-ivory/60">كلمة المرور الحالية</label>
          <input name="currentPassword" type="password" required autoComplete="current-password" className={field} />
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-[11.5px] text-ivory/60">الجديدة</label>
            <input name="newPassword" type="password" required minLength={8} autoComplete="new-password" className={field} />
          </div>
          <div>
            <label className="mb-1.5 block text-[11.5px] text-ivory/60">تأكيدها</label>
            <input name="confirmPassword" type="password" required minLength={8} autoComplete="new-password" className={field} />
          </div>
        </div>
        <p className="text-[10.5px] text-ivory/35">8 أحرف على الأقل، وفيهم حروف وأرقام.</p>
        <button
          type="submit"
          disabled={busy}
          className="btn-primary inline-flex h-11 items-center rounded-full px-5 text-[12.5px] font-bold text-ivory disabled:opacity-60"
        >
          {busy ? 'بنحفظ…' : 'غيّر كلمة المرور'}
        </button>
      </form>

      {note ? (
        <p className={cn('mt-2.5 text-[11.5px]', note.ok ? 'text-lime-ink' : 'text-red-300')}>{note.text}</p>
      ) : null}

      <div className="mt-5 rounded-2xl border border-ivory/10 bg-tint/[0.03] p-3.5">
        <p className="text-[12.5px] font-semibold text-ivory">الخروج من كل الأجهزة</p>
        <p className="mt-1 text-[11px] leading-5 text-ivory/45">
          بيسجّل خروج من كل متصفح وموبايل داخل بحسابك، ويسيب الجهاز اللي إنت عليه ده شغال.
        </p>
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            start(async () => {
              const res = await signOutEverywhereAction();
              setSignedOut(res.revoked);
            })
          }
          className="mt-3 inline-flex h-10 items-center rounded-full bg-red-500/15 px-4 text-[11.5px] text-red-200 disabled:opacity-60"
        >
          {busy ? '...' : 'اطلع من كل الأجهزة'}
        </button>
        {signedOut !== null ? (
          <p className="mt-2 text-[11.5px] text-lime-ink">
            {signedOut > 0 ? `اتقفل ${signedOut} جلسة. الجهاز ده لسه شغال.` : 'مفيش جلسات تانية مفتوحة.'}
          </p>
        ) : null}
      </div>
    </div>
  );
}
