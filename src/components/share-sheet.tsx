'use client';

import { useState } from 'react';
import { Copy } from './icons/Copy';
import { ShareNetwork } from './icons/ShareNetwork';
import { WhatsappLogo } from './icons/WhatsappLogo';
import { X } from './icons/X';

/**
 * Shares one thing (a summary or a single question) as a WhatsApp message with
 * its title and the app link.
 */
export function ShareSheet({
  title,
  subtitle,
  url,
  label = 'مشاركة',
  compact = false,
}: {
  title: string;
  subtitle?: string;
  url: string;
  label?: string;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const text = [title, subtitle, url].filter(Boolean).join('\n');

  function whatsapp() {
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  async function native() {
    try {
      if (navigator.share) await navigator.share({ title, text, url });
    } catch {
      /* dismissed */
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={label}
        className={
          compact
            ? 'inline-flex h-8 w-8 items-center justify-center rounded-full text-ivory/40 transition-colors hover:text-lime-ink'
            : 'inline-flex h-10 items-center gap-2 rounded-2xl border border-tint/15 px-3.5 text-[12.5px] text-ivory/70 transition-colors hover:border-lime dark:border-ivory/20 dark:text-ivory/70'
        }
      >
        <ShareNetwork className="h-4 w-4" strokeWidth={1.7} />
        {compact ? null : label}
      </button>

      {open ? (
        <div className="fixed inset-0 z-[70] flex items-end bg-obsidian/70 px-3 pb-3 sm:items-center sm:justify-center" onClick={() => setOpen(false)}>
          <div className="glass-strong w-full max-w-[420px] rounded-[24px] p-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <p className="text-[12.5px] font-semibold text-ivory">مشاركة</p>
              <button type="button" onClick={() => setOpen(false)} aria-label="إغلاق">
                <X className="h-4 w-4 text-ivory/45" />
              </button>
            </div>

            <div className="note-paper mt-3 rounded-[14px] px-3.5 py-3">
              <p className="text-[12.5px] leading-7 text-ivory/85">{title}</p>
              {subtitle ? <p className="mt-0.5 text-[10.5px] text-ivory/45">{subtitle}</p> : null}
              <p className="num mt-1.5 truncate text-[10px] text-lime-ink/80" dir="ltr">{url}</p>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" onClick={whatsapp} className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-[#1f7a4d] text-[12.5px] font-semibold text-white">
                <WhatsappLogo className="h-4 w-4" strokeWidth={1.8} /> واتساب
              </button>
              <button type="button" onClick={() => void copy()} className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-tint/15 text-[12.5px] text-ivory/80">
                <Copy className="h-4 w-4" strokeWidth={1.7} /> {copied ? 'اتنسخ' : 'انسخ'}
              </button>
            </div>
            {typeof navigator !== 'undefined' && 'share' in navigator ? (
              <button type="button" onClick={() => void native()} className="mt-2 inline-flex h-10 w-full items-center justify-center gap-2 rounded-2xl text-[12px] text-ivory/55">
                <ShareNetwork className="h-4 w-4" strokeWidth={1.7} /> طرق مشاركة تانية
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
