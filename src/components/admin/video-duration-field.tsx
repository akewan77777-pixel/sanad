'use client';

import { useEffect, useRef, useState } from 'react';

function human(seconds: number | null) {
  if (!seconds || seconds <= 0) return null;
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
}

/**
 * The lecture length, read from the link instead of typed. If the link can't be
 * resolved it says «مدة غير معروفة» and the lecture still saves.
 */
export function VideoDurationField() {
  const [seconds, setSeconds] = useState<number | null>(null);
  const [state, setState] = useState<'idle' | 'reading' | 'done'>('idle');
  const [url, setUrl] = useState('');
  const box = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const form = box.current?.closest('form');
    const input = form?.querySelector<HTMLInputElement>('input[name="videoUrl"]');
    if (!input) return;
    let timer: number | undefined;
    const read = () => {
      const value = input.value.trim();
      setUrl(value);
      setSeconds(null);
      if (!value) {
        setState('idle');
        return;
      }
      setState('reading');
      void fetch(`/api/admin/video-duration?url=${encodeURIComponent(value)}`)
        .then((r) => (r.ok ? r.json() : { seconds: null }))
        .then((d: { seconds?: number | null }) => setSeconds(d?.seconds ?? null))
        .catch(() => setSeconds(null))
        .finally(() => setState('done'));
    };
    const onInput = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(read, 700);
    };
    input.addEventListener('input', onInput);
    input.addEventListener('change', onInput);
    return () => {
      window.clearTimeout(timer);
      input.removeEventListener('input', onInput);
      input.removeEventListener('change', onInput);
    };
  }, []);

  const label = state === 'reading' ? 'بيقرا المدة…' : state === 'done' && url ? (human(seconds) ?? 'مدة غير معروفة') : '—';

  return (
    <div ref={box}>
      <span className="mb-1 block text-[11.5px] text-ivory/60">
        المدة <span className="text-[10px] text-ivory/35">بتتقرا من الرابط</span>
      </span>
      <div className="flex h-10 items-center rounded-xl border border-ivory/12 bg-tint/[0.04] px-3">
        <span className={`num text-[12.5px] ${seconds ? 'text-ivory/85' : 'text-ivory/40'}`}>{label}</span>
      </div>
      <input type="hidden" name="durationSeconds" value={seconds ?? ''} />
    </div>
  );
}
