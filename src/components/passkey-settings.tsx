'use client';

import { useEffect, useState } from 'react';
import { startRegistration } from '@simplewebauthn/browser';
import { play } from '../lib/sound/soundSettings';

type Pk = { id: string; label: string; created_at: string; last_used_at: string | null };

function deviceLabel() {
  const ua = navigator.userAgent;
  if (/Android/i.test(ua)) return 'موبايل أندرويد';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'آيفون';
  if (/Windows/i.test(ua)) return 'ويندوز';
  if (/Mac/i.test(ua)) return 'ماك';
  return 'جهاز';
}

/**
 * Device-lock sign-in (the fingerprint or the screen lock the phone actually has).
 * The device keeps the private key; the server only stores the public key, so a
 * leaked database cannot sign anyone in. The card hides itself when the device
 * reports no platform authenticator at all.
 */
export function PasskeySettings() {
  const [list, setList] = useState<Pk[]>([]);
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [supported, setSupported] = useState<boolean | null>(null);

  const load = async () => {
    const res = await fetch('/api/passkeys').catch(() => null);
    if (res?.ok) {
      const data = (await res.json().catch(() => null)) as { passkeys?: Pk[] } | null;
      setList(data?.passkeys ?? []);
    }
  };

  useEffect(() => {
    let dead = false;
    const pkc = (window as any).PublicKeyCredential;
    if (!pkc || typeof pkc.isUserVerifyingPlatformAuthenticatorAvailable !== 'function') {
      setSupported(false);
      return;
    }
    pkc
      .isUserVerifyingPlatformAuthenticatorAvailable()
      .then((ok: boolean) => {
        if (!dead) setSupported(!!ok);
      })
      .catch(() => {
        if (!dead) setSupported(false);
      });
    void load();
    return () => {
      dead = true;
    };
  }, []);

  const add = async () => {
    if (busy) return;
    setBusy(true);
    setMessage('');
    let registered = false;
    try {
      const optRes = await fetch('/api/passkeys/options', { method: 'POST' });
      if (!optRes.ok) throw new Error('options');
      const options = await optRes.json();
      const response = await startRegistration({ optionsJSON: options });
      const regRes = await fetch('/api/passkeys/register', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ response, label: deviceLabel() }),
      });
      const data = (await regRes.json().catch(() => null)) as { error?: string } | null;
      if (!regRes.ok) {
        play('passkeyFail');
        setMessage(data?.error ?? 'ماحصلش التفعيل، جرّب تاني.');
        return;
      }
      registered = true;
    } catch (e) {
      console.error('passkey add failed:', e);
      if (!registered) {
        play('passkeyFail');
        setMessage('الجهاز ماأكدش البصمة. جرّب تاني أو استخدم كلمة المرور.');
      }
    } finally {
      setBusy(false);
    }
    if (registered) {
      play('passkeyOk');
      setMessage('اتفعّلت. المرة الجاية تدخل بالبصمة من شاشة الدخول.');
      await load().catch(() => undefined);
    }
  };

  const remove = async (id: string) => {
    setRemoving(id);
    setMessage('');
    try {
      const res = await fetch('/api/passkeys/revoke', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) throw new Error('revoke');
      await load();
    } catch {
      setMessage('ماحصلش الحذف، جرّب تاني.');
    } finally {
      setRemoving(null);
    }
  };

  if (!supported) return null;

  return (
    <section className="sand relative mt-12 overflow-hidden rounded-[28px] p-5">
      <h2 className="font-display text-[17px] font-black text-ivory">البصمة</h2>
      <p className="mt-1 text-[11.5px] leading-6 text-ivory/50">
        تدخل ببصمة الجهاز أو قفل الشاشة بدل ما تكتب الباسورد. البصمة نفسها مش بتتخزن عندنا — الجهاز بيحتفظ بيها، وإحنا بنحتفظ بمفتاح عام بس.
      </p>

      {(
        <button
          type="button"
          onClick={add}
          disabled={busy}
          className="kx-icon mt-4 inline-flex h-11 items-center gap-2 rounded-2xl px-4 text-[12.5px] font-bold text-ivory disabled:opacity-60"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
            <path d="M12 3c-3.3 0-6 2.7-6 6v3" />
            <path d="M6 15v1.5a6 6 0 0 0 1.8 4.3" />
            <path d="M12 7c-1.1 0-2 .9-2 2v4c0 2.8.9 5 2.4 6.6" />
            <path d="M18 9c0-3.3-2.7-6-6-6" />
            <path d="M18 9v4c0 1.6-.2 3.1-.7 4.5" />
          </svg>
          {busy ? 'بيتفعّل…' : 'أضف بصمة'}
        </button>
      )}

      {message ? <p className="mt-2 text-[11px] text-ivory/60">{message}</p> : null}

      {list.length ? (
        <ul className="mt-4 space-y-2">
          {list.map((pk) => (
            <li key={pk.id} className="flex items-center justify-between gap-3 rounded-2xl px-3 py-2.5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.10)]">
              <div className="min-w-0">
                <p className="truncate text-[12.5px] font-bold text-ivory">{pk.label || 'جهاز'}</p>
                <p className="mt-0.5 text-[10.5px] text-ivory/40">
                  اتعملت {pk.created_at.slice(0, 10)}
                  {pk.last_used_at ? ` · آخر استخدام ${pk.last_used_at.slice(0, 10)}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => remove(pk.id)}
                disabled={removing === pk.id}
                className="shrink-0 rounded-xl px-3 py-1.5 text-[11px] font-bold text-red-300/90 disabled:opacity-50"
              >
                {removing === pk.id ? 'بيتشال…' : 'إزالة'}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
