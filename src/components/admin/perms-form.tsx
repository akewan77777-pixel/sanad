'use client';

import { useState, useTransition } from 'react';
import { PERM_LABELS, type AdminPerms } from '../../lib/admin-perms-shared';

type Result = { ok: boolean; error?: string };

export function AdminPermsForm({
  id,
  initial,
  save,
}: {
  id: string;
  initial: AdminPerms;
  save: (fd: FormData) => Promise<Result>;
}) {
  const [perms, setPerms] = useState<AdminPerms>(initial);
  const [state, setState] = useState<'idle' | 'saved' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [pending, start] = useTransition();

  function submit() {
    setState('idle');
    start(async () => {
      const fd = new FormData();
      fd.set('id', id);
      for (const p of PERM_LABELS) if (perms[p.key]) fd.set(`perm_${p.key}`, 'on');
      const res = await save(fd);
      if (res?.ok) {
        setState('saved');
        window.setTimeout(() => setState('idle'), 2500);
      } else {
        setState('error');
        setMessage(res?.error ?? 'مقدرناش نحفظ. جرّب تاني.');
      }
    });
  }

  return (
    <div className="mt-3">
      <div className="flex flex-wrap items-center gap-3">
        {PERM_LABELS.map((perm) => (
          <label key={perm.key} className="flex items-start gap-1.5 text-[11px] text-ivory/70" title={perm.hint}>
            <input
              type="checkbox"
              checked={perms[perm.key]}
              onChange={(e) => setPerms({ ...perms, [perm.key]: e.target.checked })}
              className="mt-0.5 h-3.5 w-3.5 accent-[#2C48E9]"
            />
            <span>
              <span className="block text-ivory/80">{perm.label}</span>
              <span className="block text-[10px] text-ivory/40">{perm.hint}</span>
            </span>
          </label>
        ))}
        <button
          type="button"
          onClick={submit}
          disabled={pending}
          className="rounded-full border border-tint/20 px-3 py-1.5 text-[11px] text-ivory/80 hover:border-lavender/40 disabled:opacity-50"
        >
          {pending ? 'بيتحفظ...' : state === 'saved' ? 'اتحفظ ✓' : 'احفظ الصلاحيات'}
        </button>
      </div>
      {state === 'error' ? <p className="mt-2 text-[11px] text-rose-300">{message}</p> : null}
    </div>
  );
}

export function RemoveAdminButton({
  id,
  name,
  remove,
}: {
  id: string;
  name: string;
  remove: (fd: FormData) => Promise<Result>;
}) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState('');
  const [pending, start] = useTransition();

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="mt-3 rounded-full border border-rose-400/30 px-3 py-1.5 text-[11px] text-rose-200 hover:bg-rose-500/10"
      >
        امسح الأدمن
      </button>
    );
  }

  return (
    <div className="mt-3 rounded-2xl border border-rose-400/30 bg-rose-500/[0.06] p-2.5">
      <p className="text-[11px] leading-6 text-rose-100">
        هيتشال وصول {name} للوحة الأدمن، وحركاته تفضل في السجل. متأكد؟
      </p>
      <div className="mt-2 flex items-center gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const fd = new FormData();
              fd.set('id', id);
              const res = await remove(fd);
              if (!res?.ok) setError(res?.error ?? 'مقدرناش نمسح. جرّب تاني.');
              else setConfirming(false);
            })
          }
          className="rounded-full bg-rose-500/90 px-3 py-1.5 text-[11px] font-semibold text-white disabled:opacity-60"
        >
          {pending ? 'بيتمسح...' : 'أيوة، امسحه'}
        </button>
        <button type="button" onClick={() => setConfirming(false)} className="text-[10.5px] text-ivory/50">
          إلغاء
        </button>
      </div>
      {error ? <p className="mt-2 text-[11px] text-rose-300">{error}</p> : null}
    </div>
  );
}

export function CreateAdminForm({ create }: { create: (fd: FormData) => Promise<Result> }) {
  const [state, setState] = useState<'idle' | 'saved' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [pending, start] = useTransition();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const fd = new FormData(form);
        start(async () => {
          const res = await create(fd);
          if (res?.ok) {
            setState('saved');
            setMessage('اتضاف. هيدخل بكلمة المرور المؤقتة ويغيّرها.');
            form.reset();
          } else {
            setState('error');
            setMessage(res?.error ?? 'مقدرناش نضيف الأدمن.');
          }
        });
      }}
      className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2"
    >
      <input name="fullName" placeholder="الاسم" required className="h-11 rounded-2xl bg-tint/[0.06] px-3 text-[13px] text-ivory placeholder:text-ivory/30 focus:bg-tint/[0.1] focus:outline-none" />
      <input name="phone" placeholder="01xxxxxxxxx" required inputMode="tel" className="num h-11 rounded-2xl bg-tint/[0.06] px-3 text-[13px] text-ivory placeholder:text-ivory/30 focus:bg-tint/[0.1] focus:outline-none" />
      <input name="tempPassword" type="password" placeholder="كلمة مرور مؤقتة" required className="h-11 rounded-2xl bg-tint/[0.06] px-3 text-[13px] text-ivory placeholder:text-ivory/30 focus:bg-tint/[0.1] focus:outline-none" />
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        {PERM_LABELS.map((perm) => (
          <label key={perm.key} className="flex items-center gap-1.5 text-[11px] text-ivory/70">
            <input type="checkbox" name={`perm_${perm.key}`} className="h-3.5 w-3.5 accent-[#2C48E9]" />
            {perm.label}
          </label>
        ))}
      </div>
      <button type="submit" disabled={pending} className="btn-primary h-11 rounded-full px-5 text-[12.5px] font-bold text-ivory disabled:opacity-60 sm:col-span-2">
        {pending ? 'بيتضاف...' : 'ضيف الأدمن'}
      </button>
      {message ? <p className={`text-[11px] sm:col-span-2 ${state === 'saved' ? 'text-lime-ink' : 'text-rose-300'}`}>{message}</p> : null}
    </form>
  );
}
