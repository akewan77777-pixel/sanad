'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Upload } from '../icons/Upload';
import { Check } from '../icons/Check';

const CHUNK = 3 * 1024 * 1024;
const MAX = 80 * 1024 * 1024;

const field =
  'h-11 w-full min-w-0 max-w-full rounded-2xl bg-tint/[0.06] px-4 text-[13px] text-ivory placeholder:text-ivory/35 focus:bg-tint/[0.09] focus:outline-none';
const label = 'mb-1.5 flex items-baseline justify-between';

function uuid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * A lecture PDF goes up in slices, so a big scanned file is not stopped by the
 * per-request limit that used to cap uploads at 4MB.
 */

/** The page count is a property of the file, so we read it instead of asking. */
async function countPages(file: File): Promise<number | null> {
  try {
    const w = window as any;
    if (!w.pdfjsLib) {
      await new Promise<void>((resolve, reject) => {
        const existing = document.querySelector<HTMLScriptElement>('script[data-pdfjs]');
        if (existing) {
          existing.addEventListener('load', () => resolve());
          existing.addEventListener('error', () => reject(new Error('pdfjs')));
          return;
        }
        const script = document.createElement('script');
        script.src = '/pdf.min.js';
        script.async = true;
        script.dataset.pdfjs = '1';
        script.addEventListener('load', () => resolve());
        script.addEventListener('error', () => reject(new Error('pdfjs')));
        document.head.appendChild(script);
      });
    }
    const pdfjs = (window as any).pdfjsLib;
    if (!pdfjs) return null;
    pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js';
    const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), disableFontFace: true }).promise;
    const pages = Number(doc.numPages) || null;
    try {
      await doc.destroy();
    } catch {}
    return pages;
  } catch {
    return null;
  }
}

export function MaterialUploader({
  subjectId,
  units,
}: {
  subjectId: string;
  units: { id: string; title: string }[];
}) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [unitId, setUnitId] = useState('');
  const [description, setDescription] = useState('');
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [reading, setReading] = useState(false);
  const [downloadAllowed, setDownloadAllowed] = useState(true);
  const [isPublished, setIsPublished] = useState(true);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const reset = () => {
    setFile(null);
    setTitle('');
    setUnitId('');
    setDescription('');
    setPageCount(null);
    setProgress(0);
    if (fileInput.current) fileInput.current.value = '';
  };

  async function upload() {
    setError(null);
    setDone(null);
    if (!file) return setError('اختار ملف PDF الأول.');
    if (!title.trim()) return setError('اكتب عنوان الملخص.');
    if (file.size > MAX) return setError('الملف أكبر من 80 ميجا. قسّمه جزئين.');

    const uploadId = uuid();
    const total = Math.ceil(file.size / CHUNK);
    setBusy(true);
    setProgress(0);

    try {
      for (let i = 0; i < total; i++) {
        const slice = file.slice(i * CHUNK, Math.min(file.size, (i + 1) * CHUNK));
        const res = await fetch('/api/admin/upload/chunk', {
          method: 'POST',
          headers: { 'content-type': 'application/octet-stream', 'x-upload-id': uploadId, 'x-chunk-index': String(i) },
          body: slice,
        });
        if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? 'chunk');
        setProgress(Math.round(((i + 1) / total) * 88));
      }

      const res = await fetch('/api/admin/upload/complete', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          uploadId,
          total,
          subjectId,
          unitId: unitId || null,
          title: title.trim(),
          description: description.trim() || null,
          pageCount,
          downloadAllowed,
          isPublished,
          fileName: file.name,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const map: Record<string, string> = {
          type: 'الملف مش PDF صحيح.',
          corrupt: 'الملف ناقص أو تالف.',
          size: 'الملف أكبر من المسموح.',
          incomplete: 'الرفع مكتملش، جرّب تاني.',
        };
        throw new Error(map[data.error] ?? 'الرفع فشل، جرّب تاني.');
      }

      setProgress(100);
      setDone(`اترفع: ${title.trim()}`);
      reset();
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'الرفع فشل، جرّب تاني.');
      setProgress(0);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-4 space-y-2">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div>
          <span className={label}>
            <span className="text-[11.5px] text-ivory/60">عنوان الملخص</span>
          </span>
          <input className={field} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <span className={label}>
            <span className="text-[11.5px] text-ivory/60">وصف</span>
            <span className="text-[10px] text-ivory/35">اختياري</span>
          </span>
          <input className={field} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={600} />
        </div>
        <div>
          <span className={label}>
            <span className="text-[11.5px] text-ivory/60">عدد الصفحات</span>
            <span className="text-[10px] text-ivory/35">بيتقرا من الملف</span>
          </span>
          <div className={`${field} flex items-center ${pageCount === null ? 'text-ivory/35' : 'text-ivory/80'}`}>
            <span className="num">{reading ? 'بيقرا الملف…' : pageCount !== null ? `${pageCount} صفحة` : '—'}</span>
          </div>
        </div>
      </div>

      <div>
        <span className={label}>
          <span className="text-[11.5px] text-ivory/60">الملف</span>
          <span className="text-[10px] text-ivory/35">PDF · حتى 80 ميجا</span>
        </span>
        <input
          ref={fileInput}
          type="file"
          accept="application/pdf"
          className="sr-only"
          onChange={(e) => {
            const f = e.currentTarget.files?.[0] ?? null;
            setFile(f);
            setDone(null);
            setError(null);
            setPageCount(null);
            if (f) {
              setReading(true);
              void countPages(f)
                .then((n) => setPageCount(n))
                .finally(() => setReading(false));
            }
            if (f && !title) setTitle(f.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').slice(0, 200));
          }}
        />
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          className="flex w-full items-center justify-between gap-3 rounded-2xl bg-tint/[0.06] px-4 py-3 text-start transition-colors hover:bg-tint/[0.09]"
        >
          <span className="flex min-w-0 items-center gap-2">
            <Upload className="h-4 w-4 shrink-0 text-ivory/55" strokeWidth={1.7} />
            <span className="min-w-0 truncate text-[12.5px] text-ivory/75" dir={file ? 'ltr' : 'rtl'}>
              {file ? file.name : 'اختار ملف PDF من جهازك'}
            </span>
          </span>
          <span className="num shrink-0 text-[10.5px] text-ivory/40">
            {file ? `${(file.size / (1024 * 1024)).toFixed(1)} ميجا` : ''}
          </span>
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 text-[11.5px] text-ivory/60">
            <input type="checkbox" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} className="accent-[#2C48E9]" /> منشور
          </label>
          <label className="flex items-center gap-2 text-[11.5px] text-ivory/60">
            <input type="checkbox" checked={downloadAllowed} onChange={(e) => setDownloadAllowed(e.target.checked)} className="accent-[#2C48E9]" /> يسمح بالتنزيل
          </label>
        </div>
        <button
          type="button"
          onClick={() => void upload()}
          disabled={busy}
          className="btn-primary inline-flex h-11 items-center rounded-full px-5 text-[12.5px] font-bold text-ivory transition-transform hover:scale-[1.02] disabled:opacity-60"
        >
          {busy ? `جارٍ الرفع ${progress}%` : 'رفع الملف'}
        </button>
      </div>

      {busy || progress > 0 ? (
        <span className="mt-1 block h-1 w-full overflow-hidden rounded-full bg-tint/10">
          <span className="block h-full bg-lime transition-[width] duration-300" style={{ width: `${progress}%` }} />
        </span>
      ) : null}

      {error ? <p className="text-[11px] text-red-300">{error}</p> : null}
      {done ? (
        <p className="flex items-center gap-1.5 text-[11px] text-lime-ink">
          <Check className="h-3.5 w-3.5" strokeWidth={2.6} /> {done}
        </p>
      ) : null}
    </div>
  );
}
