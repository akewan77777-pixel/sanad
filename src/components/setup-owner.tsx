'use client';

import { useState } from 'react';
import { BRAND } from '@/lib/brand';

/**
 * The one screen an empty install shows before anyone can sign in.
 *
 * It disappears the moment an owner exists: the server page that renders it
 * checks first and redirects away, and the endpoint it posts to checks again.
 */
export function SetupOwner() {
  const [name, setName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/bootstrap', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ full_name: name, identifier, password }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; next?: string };
      if (!res.ok) {
        setError(data.error ?? 'حصلت مشكلة. حاول تاني.');
        setBusy(false);
        return;
      }
      window.location.replace(data.next ?? '/admin');
    } catch {
      setError('الشبكة وقعت. حاول تاني.');
      setBusy(false);
    }
  }

  const field =
    'mt-2 h-12 w-full rounded-2xl border px-4 text-[14px] outline-none transition-colors';
  const label = 'text-[12px] font-bold tracking-[0.02em]';

  return (
    <main className="mx-auto flex min-h-[100svh] w-full max-w-[520px] flex-col items-center justify-center px-5 py-14">
      <div className="w-full rounded-[34px] p-7 sm:p-9" style={{ border: "1px solid rgba(255,255,255,.09)", background: "rgba(255,255,255,.035)" }}>
        <p className="text-[11px] font-bold tracking-[0.22em]" style={{ color: "hsl(var(--accent))" }}>{BRAND.name}</p>
        <h1 className="mt-3 font-display text-[24px] font-black leading-[1.6]" style={{ color: "#FFFFFF" }}>
          أول حساب أدمن
        </h1>
        <p className="mt-2 text-[13px] leading-8" style={{ color: "hsl(var(--muted-foreground))" }}>
          القاعدة فاضية، فمفيش حد يقدر يدخل لوحة الإدارة. الحساب اللي هتعمله هنا هو صاحب المنصة،
          والشاشة دي بتختفي بعد كده.
        </p>

        <form onSubmit={submit} className="mt-7 space-y-4">
          <div>
            <label className={label} style={{ color: "hsl(var(--muted-foreground))" }} htmlFor="owner-name">الاسم بالكامل</label>
            <input id="owner-name" className={field} style={{ borderColor: "rgba(255,255,255,.12)", background: "rgba(255,255,255,.05)", color: "#FFFFFF" }} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </div>
          <div>
            <label className={label} style={{ color: "hsl(var(--muted-foreground))" }} htmlFor="owner-id">الإيميل</label>
            <input id="owner-id" className={field} style={{ borderColor: "rgba(255,255,255,.12)", background: "rgba(255,255,255,.05)", color: "#FFFFFF" }} value={identifier} onChange={(e) => setIdentifier(e.target.value)} type="email" autoComplete="email" dir="ltr" />
          </div>
          <div>
            <label className={label} style={{ color: "hsl(var(--muted-foreground))" }} htmlFor="owner-pass">كلمة المرور</label>
            <input id="owner-pass" className={field} style={{ borderColor: "rgba(255,255,255,.12)", background: "rgba(255,255,255,.05)", color: "#FFFFFF" }} value={password} onChange={(e) => setPassword(e.target.value)} type="password" autoComplete="new-password" dir="ltr" />
          </div>

          {error ? <p className="text-[12.5px] leading-7" style={{ color: "#FF9A9A" }}>{error}</p> : null}

          <button
            type="submit"
            disabled={busy}
            className="mt-2 inline-flex h-12 w-full items-center justify-center rounded-full text-[13.5px] font-bold transition-opacity disabled:opacity-50" style={{ background: "hsl(var(--accent))", color: "hsl(var(--accent-foreground))" }}
          >
            {busy ? 'بنجهّز الحساب…' : 'أنشئ الحساب وادخل'}
          </button>
        </form>
      </div>
    </main>
  );
}
