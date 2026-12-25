'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft } from './icons/ArrowLeft';
import { ArrowRight } from './icons/ArrowRight';
import { Check } from './icons/Check';
import { CheckCircle2 } from './icons/CheckCircle2';
import { Search } from './icons/Search';
import { cn } from '../lib/utils';
import { formatDuration } from '../lib/format';
import { LecturePlayer } from './lecture-player';

type Item = { id: string; title: string; unit_title: string | null; duration_seconds: number | null; completed: boolean };

declare global {
  interface Window {
    YT?: any;
    onYouTubeIframeAPIReady?: () => void;
  }
}

function youtubeId(url: string | null) {
  if (!url) return null;
  const m = url.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([A-Za-z0-9_-]{6,})/);
  return m ? m[1] : null;
}

function clock(seconds: number) {
  const s = Math.max(0, Math.floor(seconds || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

export function LectureStudio({
  lesson,
  items,
  initialPosition,
  initialWatched,
  initialNoteList,
  accent,
}: {
  lesson: { id: string; title: string; description: string | null; video_url: string | null; provider: string; duration_seconds: number | null };
  items: Item[];
  initialPosition: number;
  initialWatched: number;
  initialNoteList: { at_seconds: number; body: string }[];
  accent: string;
}) {
  const positionRef = useRef(initialPosition);
  const [pos, setPos] = useState(initialPosition);
  const [watched, setWatched] = useState(initialWatched);
  const [duration, setDuration] = useState(lesson.duration_seconds ?? 0);
  const [noteList, setNoteList] = useState(initialNoteList);
  const [draft, setDraft] = useState<{ at: number; body: string } | null>(null);
  const [seek, setSeek] = useState<{ t: number; n: number } | null>(null);
  const watchedRef = useRef(initialWatched);
  const pendingWatched = useRef(0);
  const lastTick = useRef(0);
  const [completed, setCompleted] = useState(items.find((i) => i.id === lesson.id)?.completed ?? false);
  const [query, setQuery] = useState('');
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');

  const ytId = youtubeId(lesson.video_url);
  const index = items.findIndex((i) => i.id === lesson.id);
  const prev = index > 0 ? items[index - 1] : null;
  const next = index >= 0 && index < items.length - 1 ? items[index + 1] : null;

  const percent = duration > 0 ? Math.min(100, Math.round((watched / duration) * 100)) : 0;

  const filtered = useMemo(() => {
    const term = query.trim();
    if (!term) return items;
    return items.filter((i) => i.title.includes(term) || (i.unit_title ?? '').includes(term));
  }, [items, query]);

  async function save(payload: Record<string, unknown>) {
    setSaveState('saving');
    const delta = Math.round(pendingWatched.current);
    pendingWatched.current = 0;
    await fetch('/api/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lessonId: lesson.id, position: positionRef.current, watchedSeconds: delta, ...payload }),
    }).catch(() => null);
    setSaveState('saved');
    setTimeout(() => setSaveState('idle'), 1600);
  }

  useEffect(() => {
    const persist = setInterval(() => {
      if (positionRef.current > 2) void save({});
    }, 15000);

    const onHide = () => {
      if (positionRef.current > 2) {
        void fetch('/api/progress', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lessonId: lesson.id, position: positionRef.current }),
          keepalive: true,
        }).catch(() => null);
      }
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', onHide);

    return () => {
      clearInterval(persist);
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onHide);
    };
  }, [lesson.id]);

  async function saveNote(at: number, body: string) {
    const text = body.trim();
    if (!text) return;
    setNoteList((prev) => [...prev.filter((n) => n.at_seconds !== at), { at_seconds: at, body: text }].sort((a, b) => a.at_seconds - b.at_seconds));
    setDraft(null);
    await fetch(`/api/lessons/${lesson.id}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ atSeconds: at, body: text }),
    }).catch(() => null);
  }

  async function deleteNote(at: number) {
    setNoteList((prev) => prev.filter((n) => n.at_seconds !== at));
    await fetch(`/api/lessons/${lesson.id}/notes?at=${at}`, { method: 'DELETE' }).catch(() => null);
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_320px] lg:gap-10">
      <div>
        <LecturePlayer
          lessonId={lesson.id}
          youtubeId={ytId}
          src={ytId ? null : lesson.video_url}
          initialPosition={initialPosition}
          seekRequest={seek}
          onDuration={(d) => {
            if (d > 0) setDuration(d);
          }}
          onProgress={(t, playing) => {
            positionRef.current = t;
            setPos(t);
            if (playing) {
              const step = t - lastTick.current;
              // only real playback counts: a seek jumps far, a stall reports nothing
              if (lastTick.current > 0 && step > 0 && step < 5) {
                pendingWatched.current += step;
                watchedRef.current += step;
                setWatched(watchedRef.current);
              }
            }
            lastTick.current = t;
          }}
          onEnded={() => {
            setCompleted(true);
            void save({ completed: true });
          }}
        />

        <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-[clamp(1.3rem,2.6vw,1.8rem)] font-medium leading-snug text-ivory dark:text-ivory">{lesson.title}</h1>
            {lesson.description ? <p className="mt-2 max-w-[60ch] text-[13px] leading-7 text-soft">{lesson.description}</p> : null}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const value = !completed;
                setCompleted(value);
                void save({ completed: value });
              }}
              className={cn(
                'inline-flex h-10 items-center gap-2 rounded-2xl border px-3.5 text-[12.5px] transition-colors',
                completed
                  ? 'border-emerald/40 bg-emerald/10 text-emerald dark:text-emerald-soft'
                  : 'border-tint/15 text-ivory/70 hover:border-lime hover:text-ivory dark:border-ivory/20 dark:text-ivory/70',
              )}
            >
              {completed ? <CheckCircle2 className="h-4 w-4" strokeWidth={1.7} /> : <Check className="h-4 w-4" strokeWidth={1.7} />}
              {completed ? 'مكتملة' : 'علّمها كمكتملة'}
            </button>
            <span className="text-[11px] text-muted">{saveState === 'saving' ? 'بيتحفظ...' : saveState === 'saved' ? 'اتحفظ' : ''}</span>
          </div>
        </div>

        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          {prev ? (
            <Link href={`/videos/${prev.id}`} className="group flex items-center gap-3 rounded-2xl border border-tint/10 px-4 py-3 transition-colors hover:border-lime ">
              <ArrowRight className="h-4 w-4 text-ivory/40 group-hover:text-lime-ink dark:text-ivory/40" strokeWidth={1.7} />
              <span className="min-w-0">
                <span className="block text-[10.5px] text-muted">السابقة</span>
                <span className="block truncate text-[12.5px] text-ivory dark:text-ivory">{prev.title}</span>
              </span>
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link href={`/videos/${next.id}`} className="group flex items-center justify-end gap-3 rounded-2xl border border-tint/10 px-4 py-3 transition-colors hover:border-lime ">
              <span className="min-w-0 text-left">
                <span className="block text-[10.5px] text-muted">التالية</span>
                <span className="block truncate text-[12.5px] text-ivory dark:text-ivory">{next.title}</span>
              </span>
              <ArrowLeft className="h-4 w-4 text-ivory/40 group-hover:text-lime-ink dark:text-ivory/40" strokeWidth={1.7} />
            </Link>
          ) : null}
        </div>

        <div className="mt-6 rounded-[22px] border border-tint/10 bg-tint/[0.04] p-3.5 dark:border-ivory/10 dark:bg-tint/[0.03]">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11.5px] text-soft">شفت {percent}٪ من المحاضرة</span>
            <span className="num text-[10.5px] text-muted">{clock(watched)} من {duration ? clock(duration) : '—'}</span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-tint/15 dark:bg-ivory/10">
            <div className="h-full rounded-full bg-lime transition-[width] duration-500" style={{ width: `${percent}%` }} />
          </div>
          {initialPosition > 10 ? <p className="num mt-2 text-[10.5px] text-muted">هيكمل من {clock(initialPosition)} — آخر مكان وقفت عنده.</p> : null}
        </div>

        <div className="mt-4 rounded-[22px] border border-tint/10 p-3.5 dark:border-ivory/10">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[12px] text-soft">ملاحظاتك على المحاضرة</h2>
            <button
              type="button"
              onClick={() => setDraft({ at: Math.floor(pos), body: '' })}
              className="num inline-flex h-8 items-center gap-1.5 rounded-full border border-lime/40 bg-lime/10 px-3 text-[11.5px] text-ivory"
            >
              + ملاحظة عند {clock(pos)}
            </button>
          </div>

          {draft ? (
            <div className="mt-3 rounded-2xl border border-lime/30 bg-tint/[0.05] p-3">
              <span className="num text-[10.5px] text-lime-ink dark:text-lime">{clock(draft.at)}</span>
              <textarea
                value={draft.body}
                onChange={(e) => setDraft({ at: draft.at, body: e.target.value })}
                rows={3}
                autoFocus
                placeholder="اكتب الملاحظة هنا — هتتربط بالثانية دي من الفيديو..."
                className="mt-1.5 w-full resize-none rounded-xl border border-tint/[0.12] bg-ink/60 p-2.5 text-[13px] leading-7 text-ivory placeholder:text-muted/70 focus:border-lime focus:outline-none dark:border-ivory/[0.12]"
              />
              <div className="mt-2 flex items-center gap-2">
                <button type="button" onClick={() => void saveNote(draft.at, draft.body)} className="inline-flex h-8 items-center rounded-full bg-lime px-3.5 text-[11.5px] font-medium text-obsidian">
                  احفظ الملاحظة
                </button>
                <button type="button" onClick={() => setDraft(null)} className="inline-flex h-8 items-center rounded-full border border-tint/15 px-3.5 text-[11.5px] text-ivory/70">
                  إلغاء
                </button>
              </div>
            </div>
          ) : null}

          <ul className="mt-3 space-y-2">
            {noteList.map((n) => (
              <li key={n.at_seconds} className="flex items-start gap-2.5 rounded-2xl border border-tint/10 p-2.5 dark:border-ivory/10">
                <button
                  type="button"
                  onClick={() => setSeek({ t: n.at_seconds, n: Date.now() })}
                  aria-label={`شغّل من ${clock(n.at_seconds)}`}
                  className="num mt-0.5 inline-flex h-7 shrink-0 items-center rounded-full bg-lime/15 px-2.5 text-[11px] text-lime-ink ring-1 ring-lime/30 dark:text-lime"
                >
                  ▶ {clock(n.at_seconds)}
                </button>
                <p className="min-w-0 flex-1 text-[12.5px] leading-6 text-ivory/85">{n.body}</p>
                <button
                  type="button"
                  onClick={() => void deleteNote(n.at_seconds)}
                  aria-label="امسح الملاحظة"
                  className="mt-0.5 h-6 w-6 shrink-0 rounded-full text-[14px] leading-none text-ivory/40 hover:text-ivory/80"
                >
                  ×
                </button>
              </li>
            ))}
            {noteList.length === 0 ? (
              <li className="py-2 text-[12px] leading-6 text-muted">مفيش ملاحظات لسه. دوس «+ ملاحظة» وانت واقف على أي ثانية، وهتلاقيها هنا.</li>
            ) : null}
          </ul>
        </div>
      </div>

      <aside className="lg:sticky lg:top-6 lg:max-h-[calc(100svh-3rem)] lg:overflow-y-auto">
        <div className="relative">
          <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" strokeWidth={1.7} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث في المحاضرات"
            className="h-10 w-full rounded-2xl border border-tint/[0.12] bg-tint/[0.05] pr-9 pl-3 text-[12.5px] focus:border-lime focus:outline-none dark:border-ivory/[0.12] dark:bg-tint/[0.03] dark:text-ivory"
          />
        </div>
        <ul className="mt-3 space-y-1">
          {filtered.map((item) => {
            const active = item.id === lesson.id;
            return (
              <li key={item.id}>
                <Link
                  href={`/videos/${item.id}`}
                  className={cn('flex items-start gap-2.5 py-3 transition-colors', active ? 'text-ivory dark:text-ivory' : 'text-ivory/70 hover:text-ivory dark:text-ivory/60 dark:hover:text-ivory')}
                >
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: item.completed ? accent : active ? '#C8AA72' : 'rgba(137,147,155,0.45)' }}
                  />
                  <span className="min-w-0">
                    <span className="block text-[12.5px] leading-6">{item.title}</span>
                    <span className="num block text-[10px] text-muted">
                      {item.unit_title ? `${item.unit_title} · ` : ''}
                      {item.duration_seconds ? formatDuration(item.duration_seconds) : '—'}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
          {filtered.length === 0 ? <li className="py-4 text-[12px] text-muted">لا توجد نتائج.</li> : null}
        </ul>
      </aside>
    </div>
  );
}
