'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2 } from '../icons/CheckCircle2';
import { FileText } from '../icons/FileText';
import { Loader2 } from '../icons/Loader2';
import { TriangleAlert } from '../icons/TriangleAlert';
import { Upload } from '../icons/Upload';
import { countKinds, parseQuestions, type ParseResult } from '../../lib/parse-questions';

const KIND_LABEL: Record<string, string> = {
  mcq: 'اختيار من متعدد',
  true_false: 'صح وخطأ',
  essay: 'مقالي',
};

const SAMPLE = `1) المحاسبة المالية تسجّل العمليات التي حدثت.
أ) صح
ب) خطأ
الإجابة: أ

2) ما الفرق بين المحاسبة المالية والمحاسبة الإدارية؟
الإجابة: المالية بتخدم أطراف خارجية، والإدارية بتخدم الإدارة جوه الشركة.

3) القوائم المالية تُعدّ كل كم شهر؟
أ) شهر
ب) 3 شهور
ج) سنة
د) 5 سنين
الإجابة: ج
`;

async function readPdf(file: File): Promise<string> {
  const pdfjs: any = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js';
  const data = new Uint8Array(await file.arrayBuffer());
  const doc = await pdfjs.getDocument({ data }).promise;
  const parts: string[] = [];
  for (let page = 1; page <= doc.numPages; page += 1) {
    const content = await (await doc.getPage(page)).getTextContent();
    let line = '';
    let lastY: number | null = null;
    for (const item of content.items as { str: string; transform: number[] }[]) {
      const y = Math.round(item.transform[5]);
      if (lastY !== null && Math.abs(y - lastY) > 3) {
        parts.push(line.trim());
        line = '';
      }
      line += item.str;
      lastY = y;
    }
    if (line.trim()) parts.push(line.trim());
  }
  return parts.join('\n');
}

export function ImportQuestions({ examId }: { examId: string }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ParseResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<{ inserted: number; skipped: number } | null>(null);

  async function onPick(file: File | null) {
    if (!file) return;
    setError(null);
    setSaved(null);
    setResult(null);
    setFileName(file.name);
    setBusy(true);
    try {
      const lower = file.name.toLowerCase();
      let text = '';
      if (lower.endsWith('.pdf')) text = await readPdf(file);
      else if (/\.(txt|md|csv)$/.test(lower)) text = await file.text();
      else {
        setError('الملف لازم يكون PDF أو TXT.');
        setBusy(false);
        return;
      }
      const parsed = parseQuestions(text);
      if (!parsed.questions.length && !parsed.rejected.length) {
        setError('لا توجد أسئلة واضحة في الملف. تأكد من أن كل سؤال يبدأ برقم.');
      } else {
        setResult(parsed);
      }
    } catch {
      setError('تعذّرت قراءة الملف. اختر ملفًا آخر.');
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    if (!result?.questions.length) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/import-questions', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ examId, questions: result.questions }),
      });
      const data = (await res.json().catch(() => null)) as { inserted?: number; skipped?: number; error?: string; message?: string } | null;
      if (!res.ok || !data) {
        setError(data?.message ?? 'لم يتم الاستيراد. حاول مرة أخرى.');
      } else {
        setSaved({ inserted: data.inserted ?? 0, skipped: data.skipped ?? 0 });
        setResult(null);
        setFileName('');
        if (inputRef.current) inputRef.current.value = '';
        router.refresh();
      }
    } catch {
      setError('انقطع الاتصال. حاول مرة أخرى.');
    } finally {
      setBusy(false);
    }
  }

  const counts = result ? countKinds(result.questions) : null;

  return (
    <div className="space-y-3">
      <label
        className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-ivory/20 bg-tint/[0.03] px-4 py-6 text-center transition-colors hover:border-lime"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          onPick(e.dataTransfer.files?.[0] ?? null);
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.txt,.md,.csv,application/pdf,text/plain"
          className="hidden"
          onChange={(e) => onPick(e.target.files?.[0] ?? null)}
        />
        {busy ? <Loader2 className="h-5 w-5 animate-spin text-lime-ink" /> : <Upload className="h-5 w-5 text-lime-ink" />}
        <span className="text-[12.5px] font-bold text-ivory">{fileName || 'اختار ملف الأسئلة'}</span>
        <span className="text-[11px] text-ivory/45">PDF أو TXT — السحب والإفلات شغال برضه</span>
      </label>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            const blob = new Blob([SAMPLE], { type: 'text/plain;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'نموذج-أسئلة.txt';
            a.click();
            URL.revokeObjectURL(url);
          }}
          className="inline-flex h-9 items-center gap-1.5 rounded-2xl border border-ivory/15 px-3 text-[11.5px] text-ivory/65 hover:border-lime hover:text-ivory"
        >
          <FileText className="h-3.5 w-3.5" /> نزّل نموذج
        </button>
        <p className="text-[11px] leading-6 text-ivory/40">
          كل سؤال يبدأ برقم، الاختيارات بحروف (أ، ب، ج)، والإجابة في سطر «الإجابة: ب». السؤال الذي لا يحمل إجابة واضحة يُستبعد.
        </p>
      </div>

      {error ? (
        <p className="flex items-start gap-2 rounded-2xl border border-red-400/25 bg-red-500/10 px-3 py-2 text-[11.5px] leading-6 text-red-200">
          <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {error}
        </p>
      ) : null}

      {saved ? (
        <p className="flex items-center gap-2 rounded-2xl border border-emerald-400/25 bg-emerald-500/10 px-3 py-2 text-[11.5px] text-emerald-200">
          <CheckCircle2 className="h-3.5 w-3.5" /> اتضاف {saved.inserted} سؤال
          {saved.skipped ? ` · اتشال ${saved.skipped}` : ''}
        </p>
      ) : null}

      {result && counts ? (
        <div className="space-y-3 rounded-2xl border border-ivory/10 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <Chip label={`${counts.total} سؤال`} tone="lime" />
            <Chip label={`${counts.mcq} اختيار من متعدد`} />
            <Chip label={`${counts.true_false} صح وخطأ`} />
            <Chip label={`${counts.essay} مقالي`} />
            {result.rejected.length ? <Chip label={`${result.rejected.length} اتشال`} tone="warn" /> : null}
          </div>

          <ul className="max-h-64 space-y-2 overflow-y-auto pl-1">
            {result.questions.slice(0, 12).map((qq, i) => (
              <li key={i} className="rounded-xl bg-tint/[0.03] p-2.5">
                <p className="text-[11.5px] leading-6 text-ivory/85">
                  <span className="num text-ivory/35">{i + 1}.</span> {qq.prompt}
                </p>
                <p className="mt-1 text-[10.5px] text-lime-ink/80">{KIND_LABEL[qq.kind]}</p>
                {qq.options ? (
                  <p className="mt-1 text-[10.5px] leading-5 text-ivory/45">
                    {qq.options.map((o, oi) => (
                      <span key={oi} className={oi === qq.correctIndex ? 'text-emerald-300' : ''}>
                        {o}
                        {oi === qq.correctIndex ? ' ✓' : ''}
                        {oi < qq.options!.length - 1 ? ' · ' : ''}
                      </span>
                    ))}
                  </p>
                ) : null}
              </li>
            ))}
            {result.questions.length > 12 ? (
              <li className="text-[11px] text-ivory/40">و{result.questions.length - 12} سؤال كمان…</li>
            ) : null}
          </ul>

          {result.rejected.length ? (
            <details className="rounded-xl border border-amber-400/20 bg-amber-500/5 p-2.5">
              <summary className="cursor-pointer text-[11.5px] text-amber-200">الأسئلة المستبعدة ({result.rejected.length})</summary>
              <ul className="mt-2 space-y-1">
                {result.rejected.map((r, i) => (
                  <li key={i} className="text-[10.5px] leading-5 text-amber-100/70">
                    {r.reason}: {r.prompt.slice(0, 70)}
                  </li>
                ))}
              </ul>
            </details>
          ) : null}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={save}
              disabled={busy || !result.questions.length}
              className="inline-flex h-10 items-center gap-2 rounded-2xl bg-lime px-4 text-[12.5px] font-bold text-[#08080D] disabled:opacity-40"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              استورد {result.questions.length} سؤال
            </button>
            <button
              type="button"
              onClick={() => {
                setResult(null);
                setFileName('');
                if (inputRef.current) inputRef.current.value = '';
              }}
              className="inline-flex h-10 items-center rounded-2xl border border-ivory/15 px-3 text-[11.5px] text-ivory/60 hover:border-lime"
            >
              إلغاء
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Chip({ label, tone }: { label: string; tone?: 'lime' | 'warn' }) {
  const cls =
    tone === 'lime'
      ? 'border-lime/40 bg-lime/15 text-lime-ink'
      : tone === 'warn'
        ? 'border-amber-400/30 bg-amber-500/10 text-amber-200'
        : 'border-ivory/12 bg-tint/[0.04] text-ivory/60';
  return <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10.5px] ${cls}`}>{label}</span>;
}
