'use client';

import { useState, useTransition } from 'react';
import type { uploadExplain, removeExplain } from '../../app/admin/subjects/explain-actions';

type Result = { ok: boolean; error?: string; ideas?: number; chapters?: number };

export function ExplainUpload({
  subjectId,
  current,
  upload,
  remove,
}: {
  subjectId: string;
  current: { name: string; ideas: number; chapters: number } | null;
  upload: (fd: FormData) => Promise<Result>;
  remove: (fd: FormData) => Promise<Result>;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<{ name: string; ideas: number; chapters: number } | null>(null);
  const [state, setState] = useState<'idle' | 'saved' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [pending, start] = useTransition();

  async function pick(f: File | null) {
    setFile(f);
    setPreview(null);
    setState('idle');
    if (!f) return;
    const text = await f.text();
    if (f.name.toLowerCase().endsWith('.json')) {
      try {
        const doc = JSON.parse(text) as { name?: string; questions?: { chapter?: string; q?: string; exp?: string }[] };
        const ideas = (doc.questions ?? []).filter((q) => (q.q ?? '').trim() || (q.exp ?? '').trim());
        setPreview({
          name: String(doc.name ?? f.name).slice(0, 80),
          ideas: ideas.length,
          chapters: new Set(ideas.map((i) => (i.chapter ?? '').trim() || 'عام')).size,
        });
      } catch {
        setState('error');
        setMessage('الملف مش JSON صالح.');
      }
      return;
    }
    // the TXT import format: count the «نوع: شرح» blocks as the admin sees them
    const blocks = text.split(/\[\s*سؤال\s*\d+\s*\]/).slice(1);
    const ideas = blocks.filter((b) => /نوع\s*[:：]\s*شرح/.test(b)).length;
    setPreview({ name: f.name.replace(/\.[a-z0-9]+$/i, '').slice(0, 80), ideas, chapters: 1 });
    if (!ideas) {
      setState('error');
      setMessage('الملف مفيهوش أي «[سؤال N] نوع: شرح».');
    }
  }

  function save() {
    if (!file) return;
    start(async () => {
      const fd = new FormData();
      fd.set('subjectId', subjectId);
      fd.set('file', file);
      const res = await upload(fd);
      if (res.ok) {
        setState('saved');
        setMessage(`اتحفظ: ${res.ideas} فكرة في ${res.chapters} فصل.`);
        setFile(null);
      } else {
        setState('error');
        setMessage(res.error ?? 'مقدرناش نحفظ الملف.');
      }
    });
  }

  function drop() {
    start(async () => {
      const fd = new FormData();
      fd.set('subjectId', subjectId);
      const res = await remove(fd);
      setState(res.ok ? 'saved' : 'error');
      setMessage(res.ok ? 'الشرح اتشال.' : (res.error ?? 'مقدرناش نشيله.'));
    });
  }

  return (
    <div className="space-y-2.5">
      {current ? (
        <p className="text-[11.5px] leading-6 text-ivory/60">
          الحالي: «{current.name}» — {current.ideas} فكرة في {current.chapters} فصل.
        </p>
      ) : (
        <p className="text-[11.5px] leading-6 text-ivory/45">مفيش شرح مرفوع للمادة دي.</p>
      )}

      <label className="flex cursor-pointer items-center justify-between gap-2 rounded-2xl bg-tint/[0.06] px-3.5 py-3">
        <span className="text-[11.5px] text-ivory/70">{file ? file.name : 'اختار ملف الشرح (TXT أو JSON)'}</span>
        <span className="rounded-full bg-tint/[0.1] px-3 py-1 text-[10.5px] text-ivory/70">تصفح</span>
        <input type="file" accept=".txt,.json,text/plain,application/json" className="hidden" onChange={(e) => void pick(e.target.files?.[0] ?? null)} />
      </label>

      {preview ? (
        <p className="text-[11px] text-ivory/55">
          اتقرا: {preview.ideas} فكرة في {preview.chapters} فصل — «{preview.name}»
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={save}
          disabled={!file || pending}
          className="h-10 rounded-full bg-lime px-4 text-[11.5px] font-bold text-obsidian disabled:opacity-40"
        >
          {pending ? 'بيتحفظ...' : 'احفظ الشرح'}
        </button>
        {current ? (
          <button type="button" onClick={drop} disabled={pending} className="h-10 rounded-full border border-rose-400/30 px-3.5 text-[11px] text-rose-200 disabled:opacity-40">
            شيل الشرح
          </button>
        ) : null}
      </div>

      {message ? <p className={`text-[11px] ${state === 'error' ? 'text-rose-300' : 'text-lime-ink'}`}>{message}</p> : null}
    </div>
  );
}
