'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { countKinds, parseQuestions, type ParsedQuestion, type ParseResult } from '../../lib/parse-questions';

/**
 * Import questions, the way فاهم does it: pick, fill, tick, review, save.
 *
 * Every number that decides how the move feels is in MOTION below and nowhere
 * else, because the reference video is the authority and the timing will be
 * tuned against it. Measured from that video: the pill is full width when the
 * file lands, then narrows to 47% of its width over 1.34s on an ease-out curve,
 * keeping the tick and «تم» inside it, and the review sheet follows.
 */
const MOTION = {
  fillMs: 320,
  collapseMs: 1340,
  settledWidth: '47%',
  holdMs: 420,
  sheetMs: 320,
  ease: 'cubic-bezier(.22,.75,.2,1)',
};

type Phase = 'idle' | 'reading' | 'filling' | 'done' | 'error' | 'review';

async function readPdf(file: File): Promise<string> {
  const pdfjs: any = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js';
  const data = new Uint8Array(await file.arrayBuffer());
  const doc = await pdfjs.getDocument({ data }).promise;
  const parts: string[] = [];
  for (let page = 1; page <= doc.numPages; page += 1) {
    const p = await doc.getPage(page);
    const content = await p.getTextContent();
    parts.push(content.items.map((i: any) => i.str).join(' '));
  }
  return parts.join('\n');
}

const AR = '٠١٢٣٤٥٦٧٨٩';
const ar = (n: number) => String(n).replace(/[0-9]/g, (d) => AR[Number(d)]);

/** A document with a folded corner and a badge carrying the real format. */
function FileGlyph({ format }: { format: string }) {
  const label = format.toUpperCase().slice(0, 4) || 'ملف';
  return (
    <svg width="92" height="104" viewBox="0 0 92 104" aria-hidden style={{ filter: 'drop-shadow(0 10px 16px -8px rgba(0,0,0,.6))' }}>
      <path d="M14 6h44l20 20v62a10 10 0 0 1-10 10H14a10 10 0 0 1-10-10V16a10 10 0 0 1 10-10Z" fill="#242426" stroke="rgba(255,255,255,.14)" strokeWidth="1.5" />
      <path d="M58 6l20 20H64a6 6 0 0 1-6-6V6Z" fill="#2E2E31" stroke="rgba(255,255,255,.14)" strokeWidth="1.5" />
      <rect x="20" y="40" width="36" height="4" rx="2" fill="rgba(255,255,255,.20)" />
      <rect x="20" y="50" width="28" height="4" rx="2" fill="rgba(255,255,255,.14)" />
      <rect x="10" y="66" width="42" height="20" rx="5" fill="hsl(var(--accent))" />
      <text x="31" y="80" textAnchor="middle" fontSize="11" fontWeight="800" fill="#fff" style={{ fontFamily: 'ui-sans-serif, system-ui' }}>{label}</text>
    </svg>
  );
}

const KIND_LABEL: Record<string, string> = {
  mcq: 'اختيار من متعدد',
  true_false: 'صح وغلط',
  essay: 'مقالي',
  explain: 'اشرح',
};


/** One question by hand, the four types فاهم offers, in its order. */
function ManualAdd({ examId, onSaved }: { examId: string; onSaved: () => void }) {
  const [kind, setKind] = useState<'mcq' | 'true_false' | 'qa' | 'essay'>('mcq');
  const [prompt, setPrompt] = useState('');
  const [answer, setAnswer] = useState('');
  const [options, setOptions] = useState(['', '', '', '']);
  const [correct, setCorrect] = useState(0);
  const [bool, setBool] = useState(true);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const TABS: { id: typeof kind; label: string }[] = [
    { id: 'mcq', label: 'اختياري' },
    { id: 'true_false', label: 'صح وغلط' },
    { id: 'qa', label: 'سؤال وجواب' },
    { id: 'essay', label: 'مقالي' },
  ];

  async function save() {
    if (prompt.trim().length < 5) { setNote('نص السؤال قصير.'); return; }
    const question: any = { kind, prompt: prompt.trim(), points: 1 };
    if (kind === 'mcq') {
      const labels = options.map((o) => o.trim()).filter(Boolean);
      if (labels.length < 2) { setNote('محتاج اختيارين على الأقل.'); return; }
      question.options = labels;
      question.correctIndex = Math.min(correct, labels.length - 1);
    } else if (kind === 'true_false') {
      question.correctBool = bool;
    } else {
      if (!answer.trim()) { setNote(kind === 'qa' ? 'اكتب الإجابة اللي الطالب هيقارن بيها.' : 'اكتب الإجابة النموذجية.'); return; }
      question.modelAnswer = answer.trim();
    }
    setBusy(true); setNote(null);
    try {
      const res = await fetch('/api/admin/import-questions', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ examId, questions: [question] }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) { setNote(data?.message ?? 'السؤال ما اتضافش، جرّب تاني.'); return; }
      setPrompt(''); setAnswer(''); setOptions(['', '', '', '']);
      setNote('اتضاف.');
      onSaved();
    } catch { setNote('الاتصال قطع.'); } finally { setBusy(false); }
  }

  return (
    <section className="mt-8">
      <h2 className="type-heading" style={{ color: '#fff' }}>ضيف سؤال بايدك</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button key={t.id} type="button" onClick={() => setKind(t.id)}
            className="rounded-2xl px-4 py-2"
            style={{
              background: kind === t.id ? 'hsl(var(--accent))' : 'var(--card-fill)',
              color: kind === t.id ? '#fff' : 'hsl(var(--muted-foreground))',
              fontSize: 12.5, fontWeight: 700,
            }}>
            {t.label}
          </button>
        ))}
      </div>

      <textarea
        value={prompt} onChange={(e) => setPrompt(e.target.value)}
        placeholder="نص السؤال" rows={4}
        className="mt-3 w-full rounded-2xl p-3 outline-none"
        style={{ background: 'var(--card-fill)', color: 'hsl(var(--foreground))', fontSize: 13.5, border: '1px solid rgba(255,255,255,.08)' }}
      />

      {kind === 'mcq' ? (
        <div className="mt-2 space-y-2">
          {options.map((o, i) => (
            <div key={i} className="flex items-center gap-2">
              <button type="button" onClick={() => setCorrect(i)} aria-label={`اختيار ${i + 1} صح`}
                style={{ width: 28, height: 28, borderRadius: 999, background: correct === i ? 'hsl(var(--accent))' : 'var(--raised-fill)', color: '#fff', fontSize: 12 }}>
                {['أ', 'ب', 'ج', 'د'][i]}
              </button>
              <input value={o} onChange={(e) => setOptions((list) => list.map((v, j) => (j === i ? e.target.value : v)))}
                placeholder={`الاختيار ${['الأول', 'التاني', 'التالت', 'الرابع'][i]}`}
                className="h-11 flex-1 rounded-2xl px-3 outline-none"
                style={{ background: 'var(--card-fill)', color: 'hsl(var(--foreground))', fontSize: 13, border: '1px solid rgba(255,255,255,.08)' }} />
            </div>
          ))}
          <p className="type-caption" style={{ color: 'hsl(var(--muted-foreground))' }}>دوس على الحرف اللي جنب الإجابة الصح.</p>
        </div>
      ) : kind === 'true_false' ? (
        <div className="mt-2 flex gap-2">
          {[true, false].map((v) => (
            <button key={String(v)} type="button" onClick={() => setBool(v)} className="flex-1 rounded-2xl py-3"
              style={{ background: bool === v ? 'hsl(var(--accent))' : 'var(--card-fill)', color: bool === v ? '#fff' : 'hsl(var(--muted-foreground))', fontSize: 13, fontWeight: 700 }}>
              {v ? 'صح' : 'غلط'}
            </button>
          ))}
        </div>
      ) : (
        <input value={answer} onChange={(e) => setAnswer(e.target.value)}
          placeholder={kind === 'qa' ? 'اكتب الإجابة اللي الطالب هيقارن بيها' : 'الإجابة النموذجية (اختياري)'}
          className="mt-2 h-12 w-full rounded-2xl px-3 outline-none"
          style={{ background: 'var(--card-fill)', color: 'hsl(var(--foreground))', fontSize: 13, border: '1px solid rgba(255,255,255,.08)' }} />
      )}

      <button type="button" onClick={save} disabled={busy} className="mt-3 h-12 w-full rounded-2xl font-bold"
        style={{ background: 'hsl(var(--accent))', color: '#fff', opacity: busy ? 0.6 : 1 }}>
        {busy ? 'بيتحفظ…' : 'ضيف السؤال'}
      </button>
      {note ? <p className="mt-2 text-center" style={{ color: 'hsl(var(--muted-foreground))', fontSize: 12 }}>{note}</p> : null}
    </section>
  );
}

export function SanadImportQuestions({ examId }: { examId: string }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const [fileName, setFileName] = useState('');
  const [note, setNote] = useState<string | null>(null);
  const [result, setResult] = useState<ParseResult | null>(null);
  const [saved, setSaved] = useState<{ inserted: number; skipped: number } | null>(null);
  const [drag, setDrag] = useState(false);

  async function pick(file: File | null) {
    if (!file) return;
    setNote(null);
    setSaved(null);
    setResult(null);
    setFileName(file.name);
    setPhase('reading');
    try {
      const lower = file.name.toLowerCase();
      let text = '';
      if (lower.endsWith('.pdf')) text = await readPdf(file);
      else if (/\.(txt|md|csv|json)$/.test(lower)) text = await file.text();
      else {
        setNote('الملف لازم يكون PDF أو TXT أو CSV أو JSON.');
        setPhase('error');
        return;
      }
      const parsed = parseQuestions(text);
      if (!parsed.questions.length) {
        setNote(parsed.rejected.length ? 'مفيش سؤال اتقرا صح. بص على الأسئلة اللي تحت.' : 'مفيش أسئلة واضحة في الملف.');
        setPhase('error');
        setResult(parsed);
        return;
      }
      setResult(parsed);
      setPhase('filling');
      window.setTimeout(() => {
        setPhase('done');
        window.setTimeout(() => setPhase('review'), MOTION.collapseMs + MOTION.holdMs);
      }, MOTION.fillMs);
    } catch {
      setNote('مقدرناش نفتح الملف — جرّب ملف تاني أو PDF من غير صور.');
      setPhase('error');
    }
  }

  async function save() {
    if (!result?.questions.length) return;
    setPhase('reading');
    try {
      const res = await fetch('/api/admin/import-questions', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ examId, questions: result.questions }),
      });
      const data = (await res.json().catch(() => null)) as { inserted?: number; skipped?: number; message?: string } | null;
      if (!res.ok || !data) {
        setNote(data?.message ?? 'الاستيراد ما تمّش، جرّب تاني.');
        setPhase('error');
        return;
      }
      setSaved({ inserted: data.inserted ?? 0, skipped: data.skipped ?? 0 });
      setResult(null);
      setFileName('');
      setPhase('idle');
      router.refresh();
    } catch {
      setNote('الاتصال قطع. جرّب تاني.');
      setPhase('error');
    }
  }

  const collapsed = phase === 'filling' || phase === 'done' || phase === 'review';
  const accent = collapsed;
  const counts = result ? countKinds(result.questions) : null;

  return (
    <div dir="rtl" data-palette="blue" className="sanad-page" style={{ minHeight: '100svh', background: 'var(--ground)', padding: 'var(--page-margin)' }}>
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="type-heading" style={{ color: '#fff' }}>ارفع ملف أسئلة</h1>
          <p className="type-caption mt-1" style={{ color: 'hsl(var(--muted-foreground))' }} dir="ltr">TXT · CSV · JSON · PDF</p>
        </div>
      </header>

      <div className="mt-6 flex justify-center">
        <div style={{ transform: phase === 'idle' ? 'translateY(0)' : 'translateY(-2px)', transition: `transform 260ms ${MOTION.ease}` }}>
          <FileGlyph format={fileName.split('.').pop() || 'ملف'} />
        </div>
      </div>

      <div className="mt-5">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files?.[0] ?? null); }}
          className="relative flex h-[64px] w-full items-center justify-between overflow-hidden"
          style={{
            width: collapsed ? MOTION.settledWidth : '100%',
            marginInline: collapsed ? 'auto' : 0,
            borderRadius: 999,
            background: accent ? 'hsl(var(--accent))' : 'var(--card-fill)',
            border: `1px solid ${drag ? 'hsl(var(--accent))' : 'rgba(255,255,255,.14)'}`,
            transition: `width ${MOTION.collapseMs}ms ${MOTION.ease}, background ${MOTION.fillMs}ms ${MOTION.ease}, margin ${MOTION.collapseMs}ms ${MOTION.ease}`,
            paddingInline: 8,
          }}
        >
          <span className={`flex min-w-0 items-center gap-2 ${accent ? 'mx-auto' : ''}`} style={{ paddingInline: accent ? 0 : 8 }}>
            {accent ? <span aria-hidden style={{ color: '#fff', fontWeight: 800 }}>✓</span> : null}
            <span
              className="truncate"
              style={{
                color: accent ? '#fff' : 'hsl(var(--foreground))',
                fontSize: 14,
                fontWeight: 700,
                opacity: collapsed ? 0 : 1,
                transition: `opacity 180ms ${MOTION.ease}`,
                whiteSpace: 'nowrap',
              }}
            >
              {phase === 'idle' ? 'اسحب الملف هنا' : fileName}
            </span>
            {accent ? (
              <span style={{ color: '#fff', fontSize: 14, fontWeight: 800 }}>تم</span>
            ) : null}
          </span>
          {accent ? null : (
            <span
              aria-hidden
              className="grid shrink-0 place-items-center"
              style={{ width: 48, height: 48, borderRadius: 999, background: 'var(--raised-fill)', color: 'hsl(var(--accent))' }}
            >
              ↑
            </span>
          )}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept=".txt,.csv,.json,.pdf,text/plain,text/csv,application/json,application/pdf"
          className="hidden"
          onChange={(e) => pick(e.target.files?.[0] ?? null)}
        />
        {phase === 'reading' ? (
          <p className="mt-3 text-center type-caption" style={{ color: 'hsl(var(--muted-foreground))' }}>بقرا الملف…</p>
        ) : null}
        {note ? (
          <p className="mt-3 text-center" style={{ color: 'var(--danger, #F0484F)', fontSize: 12.5, lineHeight: 1.9 }}>{note}</p>
        ) : null}
        {saved ? (
          <p className="mt-3 text-center" style={{ color: 'hsl(var(--accent))', fontSize: 12.5 }}>
            اتضاف {saved.inserted} سؤال{saved.skipped ? ` · اتخطى ${saved.skipped}` : ''}
          </p>
        ) : null}
      </div>

      <ManualAdd examId={examId} onSaved={() => router.refresh()} />

      {phase === 'review' && result ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center"
          style={{ background: 'rgba(0,0,0,.45)' }}
        >
          <div
            className="w-full max-w-[430px]"
            style={{
              background: 'var(--ground)',
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
              padding: 'var(--card-pad)',
              maxHeight: '86svh',
              overflowY: 'auto',
              animation: `sheetup ${MOTION.sheetMs}ms ${MOTION.ease}`,
            }}
          >
            <div className="flex items-center justify-between">
              <h2 className="type-heading" style={{ color: '#fff' }}>مراجعة قبل الحفظ</h2>
              <button type="button" onClick={() => { setPhase('idle'); setResult(null); }} style={{ color: 'hsl(var(--muted-foreground))' }}>✕</button>
            </div>
            <p className="type-caption mt-1" style={{ color: 'hsl(var(--muted-foreground))' }}>راجع الأسئلة والإجابة</p>

            {counts ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {Object.entries(counts).filter(([k, n]) => k !== 'total' && n > 0).map(([k, n]) => (
                  <span key={k} className="rounded-full px-2.5 py-1" style={{ background: 'var(--raised-fill)', fontSize: 11, color: 'hsl(var(--muted-foreground))' }}>
                    {KIND_LABEL[k] ?? k} {ar(Number(n))}
                  </span>
                ))}
              </div>
            ) : null}

            <ul className="mt-4 space-y-2">
              {result.questions.slice(0, 40).map((q: ParsedQuestion, i: number) => (
                <li key={i} className="rounded-2xl p-3" style={{ background: 'var(--card-fill)' }}>
                  <div className="flex items-start justify-between gap-2">
                    <p className="type-body" style={{ color: 'hsl(var(--foreground))' }}>{q.prompt}</p>
                    <span className="shrink-0 rounded-full px-2 py-0.5" style={{ background: 'var(--raised-fill)', fontSize: 10, color: 'hsl(var(--muted-foreground))' }}>
                      {KIND_LABEL[q.kind] ?? q.kind}
                    </span>
                  </div>
                  {q.options?.length ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {q.options.map((o: string, oi: number) => (
                        <span key={oi} className="rounded-full px-2 py-0.5" style={{ background: 'var(--raised-fill)', fontSize: 10.5, color: 'hsl(var(--muted-foreground))' }}>
                          {['أ','ب','ج','د'][oi] ?? oi + 1}. {o}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>

            {result.rejected.length ? (
              <ul className="mt-3 space-y-2">
                {result.rejected.slice(0, 10).map((r, i) => (
                  <li key={i} className="rounded-2xl p-3" style={{ background: 'rgba(240,72,79,.08)', border: '1px solid rgba(240,72,79,.25)' }}>
                    <p style={{ color: '#F0484F', fontSize: 12, fontWeight: 700 }}>✕ {r.prompt.slice(0, 90)}</p>
                    <p style={{ color: 'hsl(var(--muted-foreground))', fontSize: 11, marginTop: 4 }}>{r.reason}</p>
                  </li>
                ))}
              </ul>
            ) : null}

            <div className="mt-5 flex gap-2 pb-2">
              <button type="button" onClick={() => { setPhase('idle'); setResult(null); }} className="h-12 flex-1 rounded-2xl" style={{ border: '1px solid rgba(255,255,255,.16)', color: 'hsl(var(--foreground))' }}>
                إلغاء
              </button>
              <button type="button" onClick={save} className="h-12 flex-1 rounded-2xl font-bold" style={{ background: 'hsl(var(--accent))', color: '#fff' }}>
                حفظ المجموعة
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
