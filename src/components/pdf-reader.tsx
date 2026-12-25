'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft } from './icons/ChevronLeft';
import { ChevronRight } from './icons/ChevronRight';
import { Download } from './icons/Download';
import { Highlighter } from './icons/Highlighter';
import { Loader2 } from './icons/Loader2';
import { Maximize2 } from './icons/Maximize2';
import { Minus } from './icons/Minus';
import { Note } from './icons/Note';
import { Plus } from './icons/Plus';
import { Search } from './icons/Search';
import { Trash } from './icons/Trash';
import { X } from './icons/X';
import { EIGHT } from '../lib/features';

/** The bundled npm build misdetects a Node environment under Next and falls
 *  back to system fonts, which wrecks the glyph metrics of embedded Arabic
 *  fonts. The prebuilt browser build in /public renders them correctly. */
function loadPdfjs(): Promise<any> {
  if (typeof window === 'undefined') return Promise.reject(new Error('no window'));
  const w = window as any;
  if (w.pdfjsLib) return Promise.resolve(w.pdfjsLib);
  return new Promise((resolve, reject) => {
    const done = () => (w.pdfjsLib ? resolve(w.pdfjsLib) : reject(new Error('pdfjs missing')));
    const existing = document.querySelector<HTMLScriptElement>('script[data-pdfjs]');
    if (existing) {
      existing.addEventListener('load', done);
      existing.addEventListener('error', () => reject(new Error('pdfjs failed')));
      return;
    }
    const script = document.createElement('script');
    script.src = '/pdf.min.js';
    script.async = true;
    script.dataset.pdfjs = '1';
    script.addEventListener('load', done);
    script.addEventListener('error', () => reject(new Error('pdfjs failed')));
    document.head.appendChild(script);
  });
}

type Rect = { x: number; y: number; w: number; h: number };
type Highlight = { id: string; page: number; rects: Rect[]; body: string | null };

export function PdfReader({ materialId, initialPage, downloadAllowed }: { materialId: string; initialPage: number; downloadAllowed: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const shellRef = useRef<HTMLDivElement | null>(null);
  const pageBoxRef = useRef<HTMLDivElement | null>(null);
  const textLayerRef = useRef<HTMLDivElement | null>(null);
  const docRef = useRef<any>(null);
  const pdfjsRef = useRef<any>(null);
  const [doc, setDoc] = useState<any>(null);
  const [page, setPage] = useState(Math.max(1, initialPage || 1));
  const [numPages, setNumPages] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<number[] | null>(null);
  const [searching, setSearching] = useState(false);

  // ---- notes on a page (paper slips) ----
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const [noteSaving, setNoteSaving] = useState(false);

  // ---- highlights ----
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [picked, setPicked] = useState<Highlight | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const lastSaved = useRef<string>('');

  const flash = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(null), 2200);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const pdfjs: any = await loadPdfjs();
        pdfjsRef.current = pdfjs;
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js';
        const task = pdfjs.getDocument({
          url: `/api/materials/${materialId}/file`,
          withCredentials: true,
          cMapUrl: '/cmaps/',
          cMapPacked: true,
          standardFontDataUrl: '/standard_fonts/',
          useSystemFonts: true,
        });
        const loaded = await task.promise;
        if (cancelled) return;
        docRef.current = loaded;
        setDoc(loaded);
        setNumPages(loaded.numPages);
        setPage((p) => Math.min(Math.max(1, p), loaded.numPages));
        // keep a full copy on the phone so this summary opens without a network
        const fileUrl = `/api/materials/${materialId}/file`;
        if (typeof caches !== 'undefined') {
          caches
            .open('kewex-pdf-v1')
            .then(async (cache) => {
              if (await cache.match(fileUrl)) return;
              const res = await fetch(fileUrl, { credentials: 'same-origin' });
              if (res.ok) await cache.put(fileUrl, res.clone());
            })
            .catch(() => {});
        }
      } catch {
        if (!cancelled) setError('تعذّر تحميل الملف.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [materialId]);

  // notes + highlights for this file, once
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [n, h] = await Promise.all([
          fetch(`/api/materials/${materialId}/notes`).then((r) => (r.ok ? r.json() : null)),
          fetch(`/api/materials/${materialId}/highlights`).then((r) => (r.ok ? r.json() : null)),
        ]);
        if (cancelled) return;
        if (n?.notes) {
          const map: Record<number, string> = {};
          for (const row of n.notes as { page: number; body: string }[]) map[row.page] = row.body;
          setNotes(map);
        }
        if (h?.highlights) setHighlights(h.highlights as Highlight[]);
      } catch {
        /* offline: the file still opens, the notes load next time */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [materialId]);

  const taskRef = useRef<any>(null);
  const queueRef = useRef<Promise<void>>(Promise.resolve());

  // Renders are strictly serialised: a new draw must never begin while the
  // previous one is still painting, or both land on the canvas and the glyphs
  // appear doubled and misaligned.
  const render = useCallback(() => {
    queueRef.current = queueRef.current.then(async () => {
      const d = docRef.current;
      const canvas = canvasRef.current;
      if (!d || !canvas) return;
      if (taskRef.current) {
        try {
          taskRef.current.cancel();
        } catch {
          /* already finished */
        }
        taskRef.current = null;
      }
      const p = await d.getPage(page);
      if (!canvasRef.current) return;
      const base = p.getViewport({ scale: 1 });
      const shellWidth = shellRef.current?.clientWidth ?? base.width;
      const fit = Math.min(2.4, Math.max(0.4, (shellWidth - 24) / base.width));
      // The device pixel ratio is baked into the viewport. Scaling the context
      // instead leaves pdf.js drawing at its own transform, which piles glyphs
      // on top of each other.
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const viewport = p.getViewport({ scale: fit * zoom * dpr });
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      // The page is RTL, so a canvas inherits direction: rtl and the 2D context
      // lays every text run right-to-left. pdf.js positions glyphs itself.
      canvas.style.direction = 'ltr';
      ctx.direction = 'ltr';
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      canvas.style.width = `${Math.floor(viewport.width / dpr)}px`;
      canvas.style.height = `${Math.floor(viewport.height / dpr)}px`;
      const task = p.render({ canvasContext: ctx, viewport });
      taskRef.current = task;
      try {
        await task.promise;
      } catch {
        /* superseded by a newer render */
      } finally {
        if (taskRef.current === task) taskRef.current = null;
      }

      // A transparent text layer on top of the canvas is what makes the page
      // selectable: without it there is nothing to drag a finger across.
      const pdfjs = pdfjsRef.current;
      const layer = textLayerRef.current;
      if (pdfjs && layer && typeof pdfjs.renderTextLayer === 'function') {
        const cssViewport = p.getViewport({ scale: fit * zoom });
        layer.innerHTML = '';
        layer.style.width = `${Math.floor(cssViewport.width)}px`;
        layer.style.height = `${Math.floor(cssViewport.height)}px`;
        layer.style.setProperty('--scale-factor', String(fit * zoom));
        try {
          const textTask = pdfjs.renderTextLayer({
            textContentSource: p.streamTextContent(),
            container: layer,
            viewport: cssViewport,
            textDivs: [],
          });
          await textTask.promise;
        } catch {
          /* the page still reads, it just cannot be selected */
        }
      }
    }).catch(() => undefined);
    return queueRef.current;
  }, [page, zoom]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void render();
    }, 60);
    return () => clearTimeout(timer);
  }, [render, doc]);

  useEffect(() => () => {
    try {
      taskRef.current?.cancel();
    } catch {
      /* noop */
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetch(`/api/materials/${materialId}/progress`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ page }),
      }).catch(() => null);
    }, 900);
    return () => clearTimeout(timer);
  }, [page, materialId]);

  // ---- select text → highlight ----
  const saveHighlight = useCallback(
    async (rects: Rect[], text: string) => {
      const key = `${page}:${text}:${rects.length}:${rects[0]?.x.toFixed(3)}`;
      if (lastSaved.current === key) return;
      lastSaved.current = key;
      try {
        const res = await fetch(`/api/materials/${materialId}/highlights`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ page, rects, body: text }),
        });
        const data = await res.json().catch(() => null);
        if (res.ok && data?.highlight) {
          setHighlights((prev) => [...prev, data.highlight as Highlight]);
          flash('اتحفظ التظليل');
        }
      } catch {
        flash('التظليل محتاج نت');
      }
    },
    [materialId, page, flash],
  );

  useEffect(() => {
    function grab() {
      if (!EIGHT) return;
      const sel = window.getSelection();
      const layer = textLayerRef.current;
      if (!sel || !layer || sel.isCollapsed || sel.rangeCount === 0) return;
      const range = sel.getRangeAt(0);
      if (!layer.contains(range.commonAncestorContainer)) return;
      // measure against the page itself, which is what the highlight layer covers
      const box = (canvasRef.current ?? layer).getBoundingClientRect();
      if (box.width < 10 || box.height < 10) return;
      const rects = Array.from(range.getClientRects())
        .filter((r) => r.width > 1.5 && r.height > 1.5)
        .map((r) => ({
          x: (r.left - box.left) / box.width,
          y: (r.top - box.top) / box.height,
          w: r.width / box.width,
          h: r.height / box.height,
        }))
        .filter((r) => r.x > -0.05 && r.x < 1.05 && r.y > -0.05 && r.y < 1.05)
        .slice(0, 120);
      const text = sel.toString().replace(/\s+/g, ' ').trim().slice(0, 500);
      if (rects.length === 0 || text.length < 2) return;
      sel.removeAllRanges();
      void saveHighlight(rects, text);
    }

    let timer = 0;
    const onUp = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(grab, 260);
    };
    document.addEventListener('pointerup', onUp);
    document.addEventListener('touchend', onUp);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('touchend', onUp);
    };
  }, [saveHighlight]);

  async function removeHighlight(h: Highlight) {
    setHighlights((prev) => prev.filter((x) => x.id !== h.id));
    setPicked(null);
    try {
      await fetch(`/api/materials/${materialId}/highlights?id=${encodeURIComponent(h.id)}`, { method: 'DELETE' });
      flash('اتمسح التظليل');
    } catch {
      flash('محتاج نت عشان يتمسح');
    }
  }

  // ---- notes ----
  function openNote() {
    setNoteDraft(notes[page] ?? '');
    setNoteOpen(true);
  }

  async function saveNote() {
    const body = noteDraft.trim();
    setNoteSaving(true);
    try {
      const res = await fetch(`/api/materials/${materialId}/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ page, body }),
      });
      if (res.ok) {
        setNotes((prev) => {
          const next = { ...prev };
          if (body) next[page] = body;
          else delete next[page];
          return next;
        });
        setNoteOpen(false);
        flash(body ? 'اتحفظت الملاحظة' : 'اتمسحت الملاحظة');
      } else {
        flash('مقدرتش أحفظ');
      }
    } catch {
      flash('مقدرتش أحفظ');
    } finally {
      setNoteSaving(false);
    }
  }

  async function search() {
    const term = query.trim();
    if (!term || !docRef.current) return;
    setSearching(true);
    const found: number[] = [];
    try {
      for (let i = 1; i <= docRef.current.numPages; i += 1) {
        const p = await docRef.current.getPage(i);
        const content = await p.getTextContent();
        const text = content.items.map((it: any) => it.str).join(' ');
        if (text.includes(term)) found.push(i);
      }
      setHits(found);
    } finally {
      setSearching(false);
    }
  }

  function fullscreen() {
    const el = shellRef.current?.parentElement;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.();
  }

  const pageNote = notes[page];
  const pageHighlights = highlights.filter((h) => h.page === page);
  const notePages = Object.keys(notes).length;

  return (
    <div className="overflow-hidden rounded-[24px] border border-tint/10 bg-ink  dark:bg-obsidian">
      <div className="flex flex-wrap items-center gap-2 px-3 py-2">
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} className="inline-flex h-8 w-8 items-center justify-center rounded text-ivory/60 disabled:opacity-30 dark:text-ivory/60" aria-label="الصفحة السابقة">
            <ChevronRight className="h-4 w-4" />
          </button>
          <span className="num min-w-[70px] text-center text-[12px] text-ivory/70 dark:text-ivory/70">{page} / {numPages || '—'}</span>
          <button type="button" onClick={() => setPage((p) => Math.min(numPages || p, p + 1))} disabled={page >= numPages} className="inline-flex h-8 w-8 items-center justify-center rounded text-ivory/60 disabled:opacity-30 dark:text-ivory/60" aria-label="الصفحة التالية">
            <ChevronLeft className="h-4 w-4" />
          </button>
        </div>

        <span className="mx-1 h-5 w-px bg-tint/10/10" />

        <div className="flex items-center gap-1">
          <button type="button" onClick={() => setZoom((z) => Math.max(0.6, z - 0.15))} className="inline-flex h-8 w-8 items-center justify-center rounded text-ivory/60 dark:text-ivory/60" aria-label="تصغير">
            <Minus className="h-4 w-4" />
          </button>
          <span className="num w-10 text-center text-[11.5px] text-muted">{Math.round(zoom * 100)}%</span>
          <button type="button" onClick={() => setZoom((z) => Math.min(3, z + 0.15))} className="inline-flex h-8 w-8 items-center justify-center rounded text-ivory/60 dark:text-ivory/60" aria-label="تكبير">
            <Plus className="h-4 w-4" />
          </button>
        </div>

        {EIGHT ? (<button
          type="button"
          onClick={openNote}
          aria-label={pageNote ? 'ملاحظتك على الصفحة' : 'اكتب ملاحظة على الصفحة'}
          className={`relative inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[11.5px] transition-colors ${pageNote ? 'bg-lime/15 text-lime-ink' : 'text-ivory/60 hover:text-ivory'}`}
        >
          <Note className="h-4 w-4" strokeWidth={1.7} />
          <span>{pageNote ? 'ملاحظتك' : 'ملاحظة'}</span>
          {notePages > 0 ? <span className="num rounded-full bg-tint/15 px-1.5 text-[9.5px] text-ivory/70">{notePages}</span> : null}
        </button>) : null}

        <div className="relative mr-auto flex items-center gap-1">
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setHits(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void search();
            }}
            placeholder="ابحث داخل الملف"
            className="h-8 w-[150px] rounded border border-tint/[0.12] bg-transparent px-2 text-[11.5px] focus:border-lime focus:outline-none dark:border-ivory/[0.12] dark:text-ivory"
          />
          <button type="button" onClick={() => void search()} className="inline-flex h-8 w-8 items-center justify-center rounded text-ivory/60 dark:text-ivory/60" aria-label="بحث">
            {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
          </button>
          <button type="button" onClick={fullscreen} className="inline-flex h-8 w-8 items-center justify-center rounded text-ivory/60 dark:text-ivory/60" aria-label="ملء الشاشة">
            <Maximize2 className="h-4 w-4" />
          </button>
          {downloadAllowed ? (
            <a href={`/api/materials/${materialId}/file?download=1`} className="inline-flex h-8 w-8 items-center justify-center rounded text-ivory/60 dark:text-ivory/60" aria-label="تنزيل">
              <Download className="h-4 w-4" />
            </a>
          ) : null}
        </div>
      </div>

      {hits ? (
        <div className="flex items-center gap-2 px-3 py-2 text-[11.5px]">
          <span className="text-muted">{hits.length > 0 ? `نتائج في ${hits.length} صفحة:` : 'لا توجد نتائج.'}</span>
          <div className="flex flex-wrap gap-1.5">
            {hits.map((h) => (
              <button key={h} type="button" onClick={() => setPage(h)} className="num rounded border border-tint/15 px-2 py-0.5 text-[11px] hover:border-lime dark:border-ivory/20">
                {h}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => setHits(null)} className="mr-auto text-muted" aria-label="إغلاق النتائج">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      {EIGHT ? (<div className="flex items-center gap-1.5 px-3 pb-1.5 text-[10.5px] text-muted">
        <Highlighter className="h-3.5 w-3.5 text-lime-ink/70" strokeWidth={1.7} />
        <span>حدد كلام بإصبعك يتظلل ويتحفظ لوحده{pageHighlights.length > 0 ? ` · ${pageHighlights.length} تظليل في الصفحة` : ''}</span>
      </div>) : null}

      <div ref={shellRef} className="flex min-h-[60svh] items-start justify-center overflow-auto bg-tint/[0.07] p-3">
        {loading ? (
          <div className="flex h-[50svh] items-center justify-center text-[12.5px] text-muted">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> جارٍ فتح الملف...
          </div>
        ) : error ? (
          <div className="flex h-[40svh] items-center justify-center text-[12.5px] text-red-600 dark:text-red-300">{error}</div>
        ) : (
          <div ref={pageBoxRef} className="relative inline-block max-w-full shadow-[0_10px_40px_-20px_rgba(0,0,0,0.4)]">
            <canvas ref={canvasRef} className="block max-w-full" />
            <div ref={textLayerRef} className="textLayer kx-text-layer" />
            {EIGHT ? (<div className="pointer-events-none absolute inset-0" style={{ zIndex: 1 }}>
              {pageHighlights.map((h) =>
                h.rects.map((r, i) => (
                  <span
                    key={`${h.id}-${i}`}
                    role="presentation"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setPicked(h);
                    }}
                    className="kx-hl pointer-events-auto"
                    style={{ left: `${r.x * 100}%`, top: `${r.y * 100}%`, width: `${r.w * 100}%`, height: `${r.h * 100}%` }}
                  />
                )),
              )}
            </div>) : null}

            {EIGHT && pageNote ? (
              <button type="button" onClick={openNote} className="note-slip" aria-label="ملاحظتك على هذه الصفحة">
                <span className="note-slip-pin" aria-hidden="true" />
                <span className="note-slip-text">{pageNote}</span>
                <span className="note-slip-foot num">صفحة {page}</span>
              </button>
            ) : null}
          </div>
        )}
      </div>

      {EIGHT && picked ? (
        <div className="flex items-center gap-2 border-t border-tint/10 px-3 py-2">
          <span className="min-w-0 flex-1 truncate text-[11.5px] text-ivory/70">{picked.body || 'تظليل'}</span>
          <button type="button" onClick={() => void removeHighlight(picked)} className="inline-flex items-center gap-1 rounded-full bg-coral/15 px-2.5 py-1 text-[11px] text-coral">
            <Trash className="h-3.5 w-3.5" strokeWidth={1.7} /> امسح
          </button>
          <button type="button" onClick={() => setPicked(null)} className="text-[11px] text-ivory/45">
            إلغاء
          </button>
        </div>
      ) : null}

      {toast ? (
        <div className="pointer-events-none fixed inset-x-0 bottom-[7.5rem] z-50 flex justify-center px-4">
          <span className="glass-strong rounded-full px-3.5 py-2 text-[11.5px] text-ivory">{toast}</span>
        </div>
      ) : null}

      {EIGHT && noteOpen ? (
        <div className="fixed inset-0 z-[60] flex items-end bg-obsidian/70 px-3 pb-3 sm:items-center sm:justify-center" onClick={() => setNoteOpen(false)}>
          <div className="w-full max-w-[420px]" onClick={(e) => e.stopPropagation()}>
            <div className="note-paper rounded-[18px] p-4">
              <div className="flex items-center justify-between">
                <p className="text-[12px] font-semibold text-ivory">ملاحظتك على صفحة {page}</p>
                <button type="button" onClick={() => setNoteOpen(false)} aria-label="إغلاق">
                  <X className="h-4 w-4 text-ivory/45" />
                </button>
              </div>
              <textarea
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                rows={5}
                maxLength={2000}
                placeholder="اكتب هنا… هترجع لك أول ما تفتح الصفحة دي تاني."
                className="note-input mt-3 w-full resize-none bg-transparent text-[13px] leading-8 text-ivory outline-none placeholder:text-ivory/30"
              />
              <div className="mt-2 flex items-center justify-between">
                <span className="num text-[10px] text-ivory/35">{noteDraft.length} / 2000</span>
                <div className="flex items-center gap-2">
                  {pageNote ? (
                    <button
                      type="button"
                      onClick={() => {
                        setNoteDraft('');
                        void saveNote();
                      }}
                      className="rounded-full px-3 py-2 text-[11.5px] text-coral"
                    >
                      امسح
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => void saveNote()}
                    disabled={noteSaving}
                    className="rounded-full bg-lime px-4 py-2 text-[12px] font-semibold text-obsidian disabled:opacity-60"
                  >
                    {noteSaving ? 'بيتحفظ…' : 'احفظ'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
