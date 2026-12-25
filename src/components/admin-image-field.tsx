'use client';

import { useRef, useState } from 'react';
import { Upload } from './icons/Upload';

/**
 * Announcement picture straight from the admin's device.
 * The file rides along with the form; no link to paste, no second step.
 */
export function AImageField({ name = 'image' }: { name?: string }) {
  const input = useRef<HTMLInputElement | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [name0, setName0] = useState<string>('');
  const [tooBig, setTooBig] = useState(false);

  const reset = () => {
    setPreview(null);
    setName0('');
    setTooBig(false);
    if (input.current) input.current.value = '';
  };

  return (
    <div>
      <input
        ref={input}
        type="file"
        name={name}
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          if (!file) {
            reset();
            return;
          }
          const big = file.size > 5 * 1024 * 1024;
          setTooBig(big);
          setName0(file.name);
          setPreview(big ? null : URL.createObjectURL(file));
        }}
      />

      <button
        type="button"
        onClick={() => input.current?.click()}
        className="group relative block h-28 w-full overflow-hidden rounded-2xl border border-dashed border-tint/25 bg-tint/[0.05] text-center transition-colors hover:border-lavender/40 hover:bg-tint/[0.08]"
      >
        {preview ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="" className="h-full w-full object-cover" loading="lazy" decoding="async" />
            <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/55 px-2 py-1 text-[10px] text-white">
              اضغط لتغيير الصورة
            </span>
          </>
        ) : (
          <span className="flex h-full flex-col items-center justify-center gap-1.5">
            <Upload className="h-5 w-5 text-ivory/55" strokeWidth={1.6} />
            <span className="text-[11.5px] text-ivory/70">اختر صورة من جهازك</span>
            <span className="text-[10px] text-ivory/40">JPG أو PNG أو WebP · حتى 5 ميجا</span>
          </span>
        )}
      </button>

      {tooBig ? (
        <p className="mt-1.5 text-[10.5px] text-red-300">الصورة أكبر من 5 ميجا، اختار صورة أصغر.</p>
      ) : name0 ? (
        <div className="mt-1.5 flex items-center justify-between gap-2">
          <p className="num min-w-0 truncate text-[10px] text-ivory/45" dir="ltr">
            {name0}
          </p>
          <button type="button" onClick={reset} className="shrink-0 text-[10.5px] text-ivory/60 underline-offset-4 hover:underline">
            إزالة
          </button>
        </div>
      ) : null}
    </div>
  );
}
