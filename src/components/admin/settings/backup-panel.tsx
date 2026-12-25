'use client';

import { useRef, useState, useTransition } from 'react';
import { cn } from '../../../lib/utils';

type Report = {
  ok: boolean;
  dryRun?: boolean;
  created_at?: string;
  counts?: Record<string, number>;
  written?: Record<string, number>;
  message?: string;
  error?: string;
};

const WORD = 'استرجاع';

const LABELS: Record<string, string> = {
  subjects: 'مواد',
  units: 'وحدات',
  lessons: 'دروس',
  users: 'حسابات',
  exams: 'اختبارات',
  questions: 'أسئلة',
  question_options: 'اختيارات',
  materials: 'ملخصات (بيانات)',
  announcements: 'إعلانات',
  attempts: 'محاولات',
  answers: 'إجابات',
  exam_dates: 'مواعيد امتحانات',
  settings: 'إعدادات',
};

export function BackupPanel() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [word, setWord] = useState('');
  const [report, setReport] = useState<Report | null>(null);
  const [busy, start] = useTransition();
  const [mode, setMode] = useState<'check' | 'restore' | null>(null);

  function send(which: 'check' | 'restore') {
    if (!file) return;
    if (word.trim() !== WORD) {
      setReport({ ok: false, message: `اكتب كلمة «${WORD}» الأول.` });
      return;
    }
    const body = new FormData();
    body.set('file', file);
    body.set('confirm', word.trim());
    body.set('mode', which);
    setMode(which);
    start(async () => {
      try {
        const res = await fetch('/api/admin/restore', { method: 'POST', body });
        const data = (await res.json()) as Report;
        setReport(data);
      } catch {
        setReport({ ok: false, message: 'الطلب مكمّلش، جرّب تاني.' });
      } finally {
        setMode(null);
      }
    });
  }

  const counts = report?.counts ?? null;
  const written = report?.written ?? null;

  return (
    <div>
      <a
        href="/api/admin/backup"
        className="btn-primary inline-flex h-11 w-full items-center justify-center rounded-full px-5 text-[12.5px] font-bold text-ivory sm:w-auto"
      >
        نزّل نسخة احتياطية
      </a>
      <p className="mt-2 text-[11px] leading-5 text-ivory/40">
        ملف JSON واحد فيه المواد والأسئلة والطلبة والدرجات والإعدادات. ملفات الملخصات نفسها (PDF والصور) مش جوه النسخة لأنها محفوظة في الداتابيز.
      </p>

      <div className="mt-5 rounded-2xl border border-ivory/10 bg-tint/[0.03] p-3.5">
        <p className="text-[12.5px] font-semibold text-ivory">استرجاع من نسخة</p>
        <p className="mt-1 text-[11px] leading-5 text-ivory/45">
          الاسترجاع بيكتب اللي في الملف فوق اللي موجود، ومبيمسحش أي حاجة. كلمات المرور الحالية بتفضل زي ما هي. الأفضل تفحص الملف الأول.
        </p>

        <div className="mt-3 flex items-center gap-2">
          <input
            ref={fileRef}
            id="backup-file"
            type="file"
            accept="application/json,.json"
            onChange={(e) => {
              setFile(e.target.files?.[0] ?? null);
              setReport(null);
            }}
            className="sr-only"
          />
          <label
            htmlFor="backup-file"
            className="inline-flex h-10 cursor-pointer items-center rounded-full bg-tint/[0.1] px-4 text-[11.5px] text-ivory/85 hover:bg-tint/[0.15]"
          >
            اختار ملف النسخة
          </label>
          <span className="min-w-0 truncate text-[11px] text-ivory/45">{file ? file.name : 'مفيش ملف مختار'}</span>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto_auto]">
          <input
            value={word}
            onChange={(e) => setWord(e.target.value)}
            placeholder={`اكتب «${WORD}»`}
            className="h-10 min-w-0 rounded-2xl bg-tint/[0.06] px-4 text-[12px] text-ivory placeholder:text-ivory/30 focus:bg-tint/[0.09] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => send('check')}
            disabled={!file || busy}
            className="inline-flex h-10 items-center justify-center rounded-full bg-tint/[0.1] px-4 text-[11.5px] text-ivory/85 disabled:opacity-40"
          >
            {busy && mode === 'check' ? 'بنفحص…' : 'افحص الملف'}
          </button>
          <button
            type="button"
            onClick={() => send('restore')}
            disabled={!file || busy || word.trim() !== WORD}
            className="inline-flex h-10 items-center justify-center rounded-full bg-red-500/15 px-4 text-[11.5px] text-red-200 disabled:opacity-40"
          >
            {busy && mode === 'restore' ? 'بنسترجع…' : 'استرجع'}
          </button>
        </div>

        {report ? (
          <div
            className={cn(
              'mt-3 rounded-xl px-3 py-2.5 text-[11.5px] leading-5',
              report.ok ? 'bg-lime/10 text-lime-ink' : 'bg-red-500/10 text-red-200',
            )}
          >
            {report.ok ? (
              <>
                <p className="font-semibold">
                  {report.dryRun ? 'الملف سليم. لسه مفيش حاجة اتكتبت.' : 'الاسترجاع خلص.'}
                  {report.created_at ? ` تاريخ النسخة: ${String(report.created_at).slice(0, 16).replace('T', ' ')}` : ''}
                </p>
                {counts ? (
                  <p className="mt-1 text-ivory/60">
                    جوه الملف:{' '}
                    {Object.entries(counts)
                      .filter(([, n]) => n > 0)
                      .map(([k, n]) => `${LABELS[k] ?? k} ${n}`)
                      .join(' · ')}
                  </p>
                ) : null}
                {written ? (
                  <p className="mt-1 text-ivory/60">
                    اتكتب:{' '}
                    {Object.entries(written)
                      .filter(([, n]) => n > 0)
                      .map(([k, n]) => `${LABELS[k] ?? k} ${n}`)
                      .join(' · ') || 'مفيش تغيير'}
                  </p>
                ) : null}
              </>
            ) : (
              <p>{report.message ?? 'الملف مش مناسب.'}</p>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
