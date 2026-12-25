'use client';

import { useEffect, useRef, useState } from 'react';
import { Download } from './icons/Download';
import { Mark } from './brand';

type BipEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

const DISMISS_KEY = 'kewex:install-dismissed:v1';

function isStandalone() {
  if (typeof window === 'undefined') return false;
  const mq = window.matchMedia('(display-mode: standalone)').matches;
  const ios = (window.navigator as unknown as { standalone?: boolean }).standalone === true;
  return mq || ios;
}

/**
 * The install invitation: a real bottom sheet, not a strip.
 * Android/Chrome gets the browser's own install dialog through
 * beforeinstallprompt; iOS has no such API, so it gets the actual steps.
 * Dismissal is remembered, and it never appears when the app is already
 * running from the home screen.
 */
export function InstallModal() {
  const [evt, setEvt] = useState<BipEvent | null>(null);
  const [open, setOpen] = useState(false);
  const [ios, setIos] = useState(false);
  const [busy, setBusy] = useState(false);
  const cta = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (isStandalone()) return;
    let dismissed = false;
    try {
      dismissed = window.localStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      dismissed = false;
    }
    if (dismissed) return;

    const ua = window.navigator.userAgent;
    const isIos = /iPad|iPhone|iPod/.test(ua) || (ua.includes('Macintosh') && 'ontouchend' in document);
    setIos(isIos);

    let timer: number | undefined;
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvt(e as BipEvent);
      // let the page settle before covering it
      timer = window.setTimeout(() => setOpen(true), 1400);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);

    // iOS never fires the event: offer the steps once, on the first visit
    if (isIos) timer = window.setTimeout(() => setOpen(true), 2200);

    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('keydown', onKey);
    const t = window.setTimeout(() => cta.current?.focus(), 120);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      window.clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function close() {
    setOpen(false);
    try {
      window.localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      /* private mode: just close for this visit */
    }
  }

  async function install() {
    if (!evt) return;
    setBusy(true);
    try {
      await evt.prompt();
      await evt.userChoice.catch(() => null);
    } finally {
      setBusy(false);
      close();
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[120] flex items-end justify-center sm:items-center" dir="rtl">
      <button
        type="button"
        aria-label="إغلاق"
        onClick={close}
        className="absolute inset-0 bg-black/60 backdrop-blur-[3px] animate-[fadein_.25s_ease]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="install-title"
        className="relative w-full max-w-[440px] rounded-t-[30px] border border-white/10 bg-[#0d1119]/95 px-6 pb-7 pt-6 text-center shadow-[0_-20px_60px_rgba(0,0,0,.55)] sm:rounded-[30px] animate-[sheetup_.32s_cubic-bezier(.22,1,.36,1)]"
      >
        <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-[20px] bg-white/[0.06] ring-1 ring-white/10">
          <Mark size={40} />
        </div>
        <h2 id="install-title" className="font-display text-[21px] font-black leading-snug text-[#f7f5ff]">
          ثبّت سند على موبايلك
        </h2>
        <p className="mx-auto mt-2 max-w-[34ch] text-[12.5px] leading-6 text-[#c9c4e0]">
          {evt
            ? 'يفتح على طول من الشاشة الرئيسية، من غير شريط المتصفح، وبيوصلك الإشعارات.'
            : 'يفتح على طول من الشاشة الرئيسية، من غير شريط المتصفح.'}
        </p>

        {ios && !evt ? (
          <ol className="mx-auto mt-4 max-w-[36ch] space-y-2 text-right text-[12px] leading-6 text-[#d6d1ea]">
            <li>
              <span className="text-[#9a94b5]">1.</span> اضغط زر المشاركة في سفاري (المربع اللي فوقه سهم).
            </li>
            <li>
              <span className="text-[#9a94b5]">2.</span> اختار «إضافة إلى الشاشة الرئيسية».
            </li>
            <li>
              <span className="text-[#9a94b5]">3.</span> اضغط «إضافة» — وهتلاقي سند مع تطبيقاتك.
            </li>
          </ol>
        ) : null}

        {evt ? (
          <button
            ref={cta}
            type="button"
            onClick={install}
            disabled={busy}
            className="mt-5 inline-flex h-14 w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-l from-[#8b7cf6] to-[#5b4bd6] text-[15px] font-black text-white shadow-[0_10px_30px_rgba(139,124,246,.35)] transition-transform active:scale-[0.99] disabled:opacity-60"
          >
            <Download className="h-5 w-5" strokeWidth={2.2} />
            {busy ? 'بيتثبّت…' : 'ثبّت التطبيق'}
          </button>
        ) : null}

        <button
          type="button"
          onClick={close}
          className="mt-3 w-full text-[11.5px] font-medium text-[#a9a3c6] transition-colors hover:text-[#d6d1ea]"
        >
          مش دلوقتي
        </button>
      </div>
    </div>
  );
}
