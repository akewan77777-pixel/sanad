'use client';

import { useEffect, useMemo, useState } from 'react';
import type { ExplainIdea } from '../lib/explain';

const readKey = (subjectId: string) => `kewex:explain:read:${subjectId}`;

export function ExplainReader({ subjectId, bookName, ideas }: { subjectId: string; bookName: string; ideas: ExplainIdea[] }) {
  const [query, setQuery] = useState('');
  const [chapter, setChapter] = useState<string | null>(null);
  const [read, setRead] = useState<Set<number>>(new Set());

  useEffect(() => {
    try {
      const raw = localStorage.getItem(readKey(subjectId));
      if (raw) setRead(new Set(JSON.parse(raw) as number[]));
    } catch {
      /* first visit */
    }
  }, [subjectId]);

  function toggle(id: number) {
    setRead((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      try {
        localStorage.setItem(readKey(subjectId), JSON.stringify([...next]));
      } catch {
        /* private mode */
      }
      return next;
    });
  }

  const chapters = useMemo(() => {
    const map = new Map<string, ExplainIdea[]>();
    for (const idea of ideas) {
      const list = map.get(idea.chapter) ?? [];
      list.push(idea);
      map.set(idea.chapter, list);
    }
    return [...map.entries()];
  }, [ideas]);

  const filtered = useMemo(() => {
    const needle = query.trim();
    return ideas.filter((idea) => {
      if (chapter && idea.chapter !== chapter) return false;
      if (!needle) return true;
      return idea.q.includes(needle) || idea.exp.includes(needle);
    });
  }, [ideas, query, chapter]);

  const donePct = ideas.length ? Math.round(([...read].filter((id) => ideas.some((i) => i.id === id)).length / ideas.length) * 100) : 0;

  return (
    <div>
      <header className="mb-4">
        <h1 className="font-display text-[clamp(1.5rem,3.6vw,2rem)] font-medium leading-tight text-ivory">{bookName}</h1>
        <p className="num mt-1.5 text-[11.5px] text-soft">
          {ideas.length} فكرة · {chapters.length} فصل · قريت {donePct}%
        </p>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-tint/10">
          <div className="h-full rounded-full bg-lime transition-all duration-500" style={{ width: `${donePct}%` }} />
        </div>
      </header>

      <div className="sticky top-0 z-10 -mx-1 mb-3 bg-obsidian/80 px-1 py-2 backdrop-blur">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="دوّر في الشرح…"
          className="h-11 w-full rounded-full bg-tint/[0.07] px-4 text-[13px] text-ivory placeholder:text-ivory/35 focus:bg-tint/[0.11] focus:outline-none"
        />
        <div className="no-scrollbar mt-2 flex gap-1.5 overflow-x-auto">
          <button
            type="button"
            onClick={() => setChapter(null)}
            aria-pressed={chapter === null}
            className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] transition-colors ${chapter === null ? 'bg-lime text-obsidian' : 'bg-tint/[0.06] text-ivory/60'}`}
          >
            كل الفصول
          </button>
          {chapters.map(([name]) => (
            <button
              key={name}
              type="button"
              onClick={() => setChapter(name === chapter ? null : name)}
              aria-pressed={chapter === name}
              className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] transition-colors ${chapter === name ? 'bg-lime text-obsidian' : 'bg-tint/[0.06] text-ivory/60'}`}
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="py-10 text-center text-[12.5px] text-soft">مفيش فكرة فيها «{query}».</p>
      ) : (
        <ul className="space-y-3 pb-6">
          {filtered.map((idea) => {
            const isRead = read.has(idea.id);
            return (
              <li key={`${idea.chapter}-${idea.id}`} className={`glass rounded-[22px] px-4 py-4 transition-opacity ${isRead ? 'opacity-70' : ''}`}>
                <div className="flex items-start justify-between gap-3">
                  <p className="text-[14.5px] font-semibold leading-8 text-ivory">{idea.q}</p>
                  <button
                    type="button"
                    onClick={() => toggle(idea.id)}
                    aria-pressed={isRead}
                    aria-label={isRead ? 'اتقريت' : 'علّمها مقروءة'}
                    className={`mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-full transition-colors ${isRead ? 'bg-lime text-obsidian' : 'bg-tint/[0.08] text-ivory/40'}`}
                  >
                    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 12.5l5 5L20 6.5" />
                    </svg>
                  </button>
                </div>
                <p className="mt-2 max-w-[62ch] text-[13px] leading-9 text-ivory/75">{idea.exp}</p>
                <p className="mt-2 text-[10px] tracking-wide text-ivory/30">{idea.chapter}</p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
