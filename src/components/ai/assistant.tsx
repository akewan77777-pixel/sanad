'use client';

import { BRAND } from '@/lib/brand';

import { AnimatePresence, m } from '../motion-lite';
import { Mark } from '../brand';
import { ArrowUp } from '../icons/ArrowUp';
import { Copy } from '../icons/Copy';
import { Check } from '../icons/Check';
import { Minus } from '../icons/Minus';
import { Sparkles } from '../icons/Sparkles';
import { X } from '../icons/X';
import { usePathname } from 'next/navigation';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { ShimmeringText } from '../text/shimmering-text';
import { TextGenerateEffect } from '../text/text-generate-effect';
import { cn } from '../../lib/utils';

type Msg = { id: string; role: 'user' | 'assistant'; content: string; created_at?: string };

type Ctx = { open: () => void; isOpen: boolean; minimized: boolean; restore: () => void; enabled: boolean };

const AiCtx = createContext<Ctx | null>(null);

export function useAi() {
  const c = useContext(AiCtx);
  if (!c) throw new Error('useAi outside provider');
  return c;
}

const pageContext: Record<string, string> = {
  '/home': 'الرئيسية',
  '/subjects': 'قائمة المواد الدراسية',
  '/videos': 'المحاضرات',
  '/library': 'مكتبة الملخصات',
  '/exams': 'الاختبارات',
  '/settings': 'الإعدادات',
};

export function AiProvider({ children, enabled = true }: { children: ReactNode; enabled?: boolean }) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);

  const open = useCallback(() => {
    setIsOpen(true);
    setMinimized(false);
  }, []);
  const restore = useCallback(() => {
    setIsOpen(true);
    setMinimized(false);
  }, []);

  const value = useMemo(() => ({ open, isOpen, minimized, restore, enabled }), [open, isOpen, minimized, restore, enabled]);

  return (
    <AiCtx.Provider value={value}>
      {children}
      {enabled ? (
        <AiPanel pathname={pathname} isOpen={isOpen} setIsOpen={setIsOpen} minimized={minimized} setMinimized={setMinimized} />
      ) : null}
    </AiCtx.Provider>
  );
}

export function AiTrigger({ children, className }: { children: ReactNode; className?: string }) {
  const { open, enabled } = useAi();
  if (!enabled) return <span className={className}>{children}</span>;
  return (
    <button type="button" onClick={open} data-sound="assistant" className={cn('relative', className)} aria-label={`افتح مساعد ${BRAND.name} AI`}>
      <m.span layoutId="ledgr-ai-core" className="inline-flex" transition={{ type: 'spring', stiffness: 260, damping: 28 }}>
        {children}
      </m.span>
      {/* the pulse now lives in the assistant mark itself (a soft glow), not as a ring around the button */}
    </button>
  );
}

function Rich({ text }: { text: string }) {
  const clean = text.replace(/^#{1,6}\s+/gm, '').replace(/^\s*[*\-]\s+/gm, '• ');
  const parts = clean.split(/(\*\*[^*]+\*\*)/g);
  return (
    <p className="whitespace-pre-wrap">
      {parts.map((part, i) =>
        part.length > 4 && part.startsWith('**') && part.endsWith('**') ? (
          <strong key={i} className="font-bold text-ivory">
            {part.slice(2, -2)}
          </strong>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </p>
  );
}

function AiPanel({
  pathname,
  isOpen,
  setIsOpen,
  minimized,
  setMinimized,
}: {
  pathname: string;
  isOpen: boolean;
  setIsOpen: (v: boolean) => void;
  minimized: boolean;
  setMinimized: (v: boolean) => void;
}) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const ctxLabel =
    pageContext[pathname] ??
    (pathname.startsWith('/subjects/')
      ? 'تفاصيل مادة'
      : pathname.startsWith('/library/')
        ? 'قارئ ملخص'
        : pathname.startsWith('/videos/')
          ? 'محاضرة'
          : '');

  useEffect(() => {
    if (!isOpen || loaded) return;
    setLoaded(true);
    fetch('/api/ai/messages')
      .then((r) => (r.ok ? r.json() : { messages: [] }))
      .then((d: { messages?: Msg[] }) => setMessages(d.messages ?? []))
      .catch(() => null);
  }, [isOpen, loaded]);

  useEffect(() => {
    if (!isOpen) return;
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, isOpen, busy]);

  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    if (window.innerWidth < 1024) document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isOpen]);

  const send = async () => {
    const text = draft.trim();
    if (!text || busy) return;
    setDraft('');
    setError(null);
    setBusy(true);
    const userMsg: Msg = { id: `u-${Date.now()}`, role: 'user', content: text };
    const aiId = `a-${Date.now()}`;
    setMessages((m) => [...m, userMsg, { id: aiId, role: 'assistant', content: '' }]);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ message: text, context: ctxLabel }),
      });
      if (!res.ok || !res.body) {
        const detail = await res.text().catch(() => '');
        setError(
          res.status === 503 ? 'المساعد غير مهيّأ على السيرفر.' : `حصل خطأ (${res.status}). ${detail.slice(0, 80)}`,
        );
        setMessages((m) => m.filter((x) => x.id !== aiId));
        setBusy(false);
        return;
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let full = '';
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = dec.decode(value, { stream: true });
        full += chunk;
        setMessages((m) => m.map((x) => (x.id === aiId ? { ...x, content: x.content + chunk } : x)));
      }
      if (!full.trim()) {
        setError('لم يردّ المساعد. حاول مرة أخرى بعد قليل.');
        setMessages((m) => m.filter((x) => x.id !== aiId));
      }
    } catch {
      setError('انقطع الاتصال. حاول مرة أخرى.');
    } finally {
      setBusy(false);
    }
  };

  const copy = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text).catch(() => null);
    setCopied(id);
    window.setTimeout(() => setCopied(null), 1400);
  };

  const lastAi = [...messages].reverse().find((m) => m.role === 'assistant' && m.content.trim());

  return (
    <>
      <AnimatePresence>
        {minimized && !isOpen ? (
          <m.button
            key="orb"
            type="button"
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.4, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            onClick={() => {
              setIsOpen(true);
              setMinimized(false);
            }}
            className="fixed bottom-[calc(7.5rem+env(safe-area-inset-bottom))] left-4 z-40 lg:bottom-8 lg:left-8"
            aria-label={`افتح مساعد ${BRAND.name} AI`}
          >
            <span className="glass-strong flex h-14 w-14 items-center justify-center rounded-full">
              <Mark size={30} breathe={false} />
            </span>
          </m.button>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {isOpen ? (
          <m.div
            key="panel"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 lg:items-center lg:justify-start lg:bg-black/35 lg:pl-8"
            onClick={() => setIsOpen(false)}
          >
            <m.div
              initial={{ y: 40, scale: 0.94, opacity: 0 }}
              animate={{ y: 0, scale: 1, opacity: 1 }}
              exit={{ y: 30, scale: 0.95, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 240, damping: 26 }}
              onClick={(e: any) => e.stopPropagation()}
              className="glass-strong relative flex h-[86svh] w-full max-w-[560px] flex-col overflow-hidden rounded-t-[30px] lg:h-[74vh] lg:rounded-[30px]"
            >
              <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(60%_100%_at_20%_0%,rgba(74,86,222,0.16),transparent_70%)]" />
              <header className="relative flex items-center gap-3 px-4 py-3.5">
                <m.span layoutId="ledgr-ai-core" className="inline-flex" transition={{ type: 'spring', stiffness: 260, damping: 28 }}>
                  <Mark size={30} breathe={false} />
                </m.span>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-[14.5px] font-black text-ivory">{BRAND.name} AI</p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-lime-ink/85">
                    <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-lime" /> متصل
                    {ctxLabel ? <span className="text-ivory/35">· {ctxLabel}</span> : null}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    setMinimized(true);
                  }}
                  aria-label="تصغير"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-ivory/45 hover:text-ivory"
                >
                  <Minus className="h-4 w-4" strokeWidth={1.8} />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="إغلاق"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-ivory/45 hover:text-ivory"
                >
                  <X className="h-4 w-4" strokeWidth={1.8} />
                </button>
              </header>

              <div ref={scrollRef} className="relative flex-1 overflow-y-auto overscroll-contain px-4 py-4">
                {messages.length === 0 ? (
                  <div className="mt-6 text-center">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center">
                      <Mark size={52} breathe={false} />
                    </div>
                    <p className="mt-4 font-display text-[16px] font-black text-ivory">أهلاً بك. أنا {BRAND.name} AI</p>
                    <p className="mx-auto mt-2 max-w-[34ch] text-[12px] leading-7 text-ivory/55">
                      <TextGenerateEffect text="كيف أساعدك؟ اسأل عن أي مادة، أو اطلب شرح فكرة خطوة بخطوة، أو أسئلة تدريب." />
                    </p>
                  </div>
                ) : (
                  <ul className="space-y-3">
                    {messages.filter((m) => m.role === 'user' || m.content.trim().length > 0 || busy).map((m) => (
                      <li key={m.id} className={m.role === 'user' ? 'flex justify-start' : 'flex justify-end'}>
                        <div
                          className={
                            m.role === 'user'
                              ? 'max-w-[86%] rounded-[20px] rounded-bl-md bg-lime px-3.5 py-2.5 text-[13px] leading-7 text-[#08080D]'
                              : 'relative max-w-[88%] rounded-[20px] rounded-br-md border border-tint/[0.07] bg-tint/[0.045] px-3.5 py-2.5 text-[13px] leading-7 text-ivory/90'
                          }
                        >
                          {m.role === 'assistant' && m.content ? (
                            <Rich text={m.content} />
                          ) : (
                            <p className="whitespace-pre-wrap">{m.content || (busy ? '…' : '')}</p>
                          )}
                          {m.role === 'assistant' && m.content ? (
                            <button
                              type="button"
                              onClick={() => copy(m.id, m.content)}
                              className="mt-1.5 inline-flex items-center gap-1 text-[10.5px] text-ivory/35 hover:text-lime-ink"
                            >
                              {copied === m.id ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                              {copied === m.id ? 'تم النسخ' : 'نسخ'}
                            </button>
                          ) : null}

                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                {busy ? (
                  <div className="mt-3 flex items-center gap-2 text-[11px] text-ivory/45">
                    <span className="flex gap-1">
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-lime [animation-delay:-0.2s]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-lime [animation-delay:-0.1s]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-lime" />
                    </span>
                    <ShimmeringText text="بيفكر…" wave className="text-ivory/80" />
                  </div>
                ) : null}
                {error ? (
                  <p className="mt-3 rounded-2xl border border-red-400/25 bg-red-500/10 px-3 py-2 text-[11.5px] text-red-200">
                    {error}
                  </p>
                ) : null}
              </div>

              <div className="relative border-t border-tint/[0.08] p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
                <div className="flex items-end gap-2">
                  <textarea
                    ref={inputRef}
                    rows={1}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        void send();
                      }
                    }}
                    placeholder="اسأل عن أي شيء في المنهج…"
                    className="max-h-32 min-h-[46px] flex-1 resize-none rounded-[18px] border border-tint/[0.10] bg-tint/[0.05] px-3.5 py-3 text-[13px] text-ivory placeholder:text-ivory/35 focus:border-lime/60 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => void send()}
                    disabled={!draft.trim() || busy}
                    aria-label="إرسال"
                    className={`flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-full transition-all duration-300 ${
                      draft.trim() && !busy
                        ? 'bg-lime text-[#08080D] shadow-[0_16px_36px_-16px_rgba(74,86,222,0.9)]'
                        : 'bg-tint/[0.07] text-ivory/30'
                    }`}
                  >
                    <ArrowUp className="h-[18px] w-[18px]" strokeWidth={2.4} />
                  </button>
                </div>
                {lastAi ? (
                  <p className="mt-2 flex items-center gap-1 px-1 text-[9.5px] text-ivory/25">
                    <Sparkles className="h-2.5 w-2.5" /> {BRAND.name} AI ممكن يغلط، راجع المادة الأصلية.
                  </p>
                ) : null}
              </div>
            </m.div>
          </m.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
