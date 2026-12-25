'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';

type Slot = 'avatar' | 'cover';

/**
 * Clicking the image itself offers two ways to change it (gallery or camera),
 * uploads immediately with a progress readout, and refreshes the card. No save button.
 */
export function ProfileImagePicker({
  slot,
  label,
  children,
  className,
  sheetClassName,
}: {
  slot: Slot;
  label: string;
  children: React.ReactNode;
  className?: string;
  sheetClassName?: string;
}) {
  const router = useRouter();
  const gallery = useRef<HTMLInputElement | null>(null);
  const camera = useRef<HTMLInputElement | null>(null);
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  useEffect(() => setMounted(true), []);

  const send = (file: File) => {
    setError(null);
    setBusy(1);
    const body = new FormData();
    body.append('slot', slot);
    body.append('file', file);
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/profile/image');
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) setBusy(Math.max(1, Math.round((event.loaded / event.total) * 100)));
    };
    xhr.onload = () => {
      setBusy(0);
      if (xhr.status === 200) {
        setOpen(false);
        startTransition(() => router.refresh());
        return;
      }
      let code = '';
      try {
        code = JSON.parse(xhr.responseText)?.error ?? '';
      } catch {
        code = '';
      }
      setError(
        code === 'size'
          ? slot === 'avatar'
            ? 'الصورة أكبر من 2 ميجا.'
            : 'الصورة أكبر من 4 ميجا.'
          : code === 'type'
            ? 'الملف لازم يكون صورة (JPG أو PNG أو WebP).'
            : 'الرفع ماحصلش، جرّب تاني.',
      );
    };
    xhr.onerror = () => {
      setBusy(0);
      setError('الشبكة قطعت الرفع، جرّب تاني.');
    };
    xhr.send(body);
  };

  const pick = (input: HTMLInputElement | null) => {
    setOpen(false);
    input?.click();
  };

  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-label={label} className={className}>
        {children}
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-[inherit] bg-black/25 opacity-0 transition-opacity group-hover:opacity-100">
          <span className="rounded-full bg-black/55 px-2 py-1 text-[9.5px] font-bold text-white">تغيير</span>
        </span>
        <span className="pointer-events-none absolute bottom-1.5 left-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/55 text-white">
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 8h3l2-2h6l2 2h3v11H4z" />
            <circle cx="12" cy="13" r="3.2" />
          </svg>
        </span>
      </button>

      {busy > 0 ? (
        <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-[inherit] bg-black/55 text-white">
          <span className="num text-[11px] font-bold">{busy}%</span>
          <span className="h-1 w-12 overflow-hidden rounded-full bg-white/25">
            <span className="block h-full bg-white transition-[width]" style={{ width: `${busy}%` }} />
          </span>
        </span>
      ) : null}

      {open && mounted
        ? createPortal(
            <>
          <button
            type="button"
            aria-label="إغلاق"
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-40 cursor-default bg-black/50 backdrop-blur-[2px]"
          />
          <div className={`glass-strong fixed inset-x-4 bottom-[calc(6.25rem+env(safe-area-inset-bottom))] z-50 overflow-hidden rounded-[22px] shadow-2xl sm:left-1/2 sm:right-auto sm:w-72 sm:-translate-x-1/2 ${sheetClassName ?? ''}`}>
            <p className="px-4 pb-1 pt-3 text-[11px] text-muted">تغيير {label.includes('غلاف') ? 'الغلاف' : 'الصورة'}</p>
            <button type="button" onClick={() => pick(gallery.current)} className="block w-full px-4 py-3 text-start text-[13px] text-ivory hover:bg-tint/[0.06]">
              من الهاتف
            </button>
            <button type="button" onClick={() => pick(camera.current)} className="block w-full border-t border-tint/10 px-4 py-3 text-start text-[13px] text-ivory hover:bg-tint/[0.06]">
              التقاط صورة
            </button>
            <button type="button" onClick={() => setOpen(false)} className="block w-full border-t border-tint/10 px-4 py-3 text-start text-[13px] text-muted hover:bg-tint/[0.06]">
              إلغاء
            </button>
          </div>
            </>,
            document.body,
          )
        : null}

      {error ? (
        <p className="absolute inset-x-0 top-full z-30 mt-1 rounded-xl bg-red-500/90 px-2 py-1 text-[10px] text-white">{error}</p>
      ) : null}

      <input
        ref={gallery}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          if (file) send(file);
          event.currentTarget.value = '';
        }}
      />
      <input
        ref={camera}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          if (file) send(file);
          event.currentTarget.value = '';
        }}
      />
    </div>
  );
}
