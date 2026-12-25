'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

const CHARACTERS = ['c01', 'c02', 'c03', 'c04', 'c05', 'c06', 'c07', 'c08', 'c09', 'c10'];

/**
 * The ready-made characters. Tapping one sets it as the student's profile
 * picture, so it shows up in the header and everywhere else the picture appears.
 */
export function CharacterPicker({ current }: { current: string | null }) {
  const router = useRouter();
  const [picked, setPicked] = useState<string | null>(current);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [, startTransition] = useTransition();

  const choose = async (key: string) => {
    if (busy) return;
    setBusy(key);
    setError('');
    try {
      const res = await fetch('/api/profile/character', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ key }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setPicked(key);
      startTransition(() => router.refresh());
    } catch {
      setError('ماحصلش الحفظ، جرّب تاني.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="sand relative mt-12 overflow-hidden rounded-[28px] p-5">
      <h2 className="font-display text-[17px] font-black text-ivory">شخصيتك</h2>
      <p className="mt-1 text-[11.5px] leading-6 text-ivory/50">اختار شخصيتك، وهتظهر في الهيدر وفي كل مكان بيظهر فيه اسمك.</p>

      <div className="mt-4 grid grid-cols-4 gap-2.5">
        {CHARACTERS.map((key, i) => {
          const on = picked === key;
          const loading = busy === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => choose(key)}
              aria-pressed={on}
              aria-label={`الشخصية ${i + 1}`}
              className={`relative aspect-square overflow-hidden rounded-full transition-transform duration-200 active:scale-95 ${
                on
                  ? 'shadow-[inset_0_0_0_2px_#A594FF,0_0_0_2px_rgba(140,123,240,0.45)]'
                  : 'shadow-[inset_0_0_0_1px_rgba(255,255,255,0.14)]'
              }`}
              style={{ background: 'radial-gradient(circle at 50% 30%, rgba(150,132,255,0.22), rgba(150,132,255,0.06) 70%)' }}
            >
              <img
                src={`/avatars/${key}.png`}
                alt=""
                draggable={false}
                className={`h-full w-full scale-[1.08] object-cover object-top transition-opacity duration-200 ${loading ? 'opacity-40' : 'opacity-100'}`}
              />
              {on ? (
                <span className="absolute bottom-0.5 left-1/2 flex h-4 w-4 -translate-x-1/2 items-center justify-center rounded-full bg-[#A594FF] text-[9px] font-black text-[#1B1533]">
                  ✓
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      {error ? <p className="mt-2 text-[11px] text-red-300">{error}</p> : null}
    </section>
  );
}
