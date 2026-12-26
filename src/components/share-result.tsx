'use client';

import { BRAND, brandHost } from '@/lib/brand';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Share } from './icons/Share';

type Props = {
  pct: number;
  score: number;
  max: number;
  subject: string;
  title: string;
  passed: boolean;
  who: string;
};

const W = 1080;
const H = 1350;

/** The card is drawn once, on demand, entirely in the browser: no upload, no link. */
function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function ShareResult({ pct, score, max, subject, title, passed, who }: Props) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const draw = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    try {
      await document.fonts.ready;
    } catch {
      /* keep the fallback face */
    }

    // sand ground, the same material the app's own surfaces use
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#f3e8d2');
    bg.addColorStop(0.45, '#ecdcbd');
    bg.addColorStop(1, '#e0caa2');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // the glow lives inside the frame, no border anywhere
    const glow = ctx.createRadialGradient(W * 0.78, H * 0.12, 0, W * 0.78, H * 0.12, W * 0.85);
    glow.addColorStop(0, passed ? 'rgba(127,243,224,0.55)' : 'rgba(196,138,94,0.45)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
    const glow2 = ctx.createRadialGradient(W * 0.1, H * 0.9, 0, W * 0.1, H * 0.9, W * 0.7);
    glow2.addColorStop(0, 'rgba(139,124,246,0.35)');
    glow2.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow2;
    ctx.fillRect(0, 0, W, H);

    // grain so the sand reads as material, not flat colour
    ctx.save();
    ctx.globalAlpha = 0.05;
    for (let i = 0; i < 2600; i++) {
      ctx.fillStyle = i % 2 ? '#7a6a4e' : '#ffffff';
      ctx.fillRect(Math.random() * W, Math.random() * H, 2, 2);
    }
    ctx.restore();

    ctx.direction = 'rtl';
    ctx.textAlign = 'right';

    // brand
    ctx.fillStyle = '#1a1712';
    ctx.font = '700 46px "Ko Khalaya", system-ui, sans-serif';
    ctx.fillText(BRAND.name, W - 72, 110);
    ctx.font = '400 24px "Ko Khalaya", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(26,23,18,0.55)';
    ctx.fillText('منصة أكاديمية', W - 72, 148);

    // the character, with the mood drawn on its face
    const mascot = new Image();
    mascot.src = '/icons/icon-192-v7.png';
    await new Promise<void>((res) => {
      if (mascot.complete) return res();
      mascot.onload = () => res();
      mascot.onerror = () => res();
    });
    const mx = W - 230;
    const my = 330;
    const ms = 190;
    ctx.save();
    ctx.shadowColor = 'rgba(26,23,18,0.25)';
    ctx.shadowBlur = 40;
    ctx.shadowOffsetY = 14;
    if (mascot.width) ctx.drawImage(mascot, mx - ms / 2, my - ms / 2, ms, ms);
    ctx.restore();
    // mouth: a smile when it passed, a flat wobble when it did not
    ctx.save();
    ctx.strokeStyle = 'rgba(26,23,18,0.85)';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (passed) {
      ctx.arc(mx, my + 34, 34, 0.15 * Math.PI, 0.85 * Math.PI);
    } else {
      ctx.moveTo(mx - 30, my + 56);
      ctx.quadraticCurveTo(mx - 10, my + 40, mx + 6, my + 56);
      ctx.quadraticCurveTo(mx + 18, my + 68, mx + 32, my + 52);
    }
    ctx.stroke();
    ctx.restore();

    // the line that does the talking
    ctx.textAlign = 'right';
    ctx.fillStyle = '#1a1712';
    ctx.font = '700 96px "Ko Khalaya", system-ui, sans-serif';
    ctx.fillText(passed ? 'عدّيتها' : 'جبت العيد', W - 72, 600);
    ctx.font = '400 34px "Ko Khalaya", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(26,23,18,0.62)';
    ctx.fillText(passed ? 'النتيجة عدّت، ولسه فيه وقت تحسّن أكتر.' : 'حصل خير — دي محاولة، ومش آخر محاولة.', W - 72, 656);

    // score block: dark glass so the number carries
    ctx.save();
    ctx.shadowColor = 'rgba(26,23,18,0.28)';
    ctx.shadowBlur = 50;
    ctx.shadowOffsetY = 18;
    ctx.fillStyle = 'rgba(16,14,22,0.92)';
    roundRect(ctx, 72, 720, W - 144, 300, 44);
    ctx.fill();
    ctx.restore();
    const sheen = ctx.createLinearGradient(72, 720, W - 72, 1020);
    sheen.addColorStop(0, 'rgba(255,255,255,0.10)');
    sheen.addColorStop(0.5, 'rgba(255,255,255,0.01)');
    sheen.addColorStop(1, 'rgba(255,255,255,0.06)');
    ctx.fillStyle = sheen;
    roundRect(ctx, 72, 720, W - 144, 300, 44);
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.fillStyle = passed ? '#7ff3e0' : '#e8b48a';
    ctx.font = '700 150px "Ko Khalaya", system-ui, sans-serif';
    ctx.fillText(`${pct}%`, 132, 880);
    ctx.font = '400 34px "Ko Khalaya", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(247,245,255,0.78)';
    ctx.fillText(`${score} من ${max} درجة`, 136, 936);

    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(247,245,255,0.9)';
    ctx.font = '700 40px "Ko Khalaya", system-ui, sans-serif';
    ctx.fillText(title.slice(0, 34), W - 132, 810);
    ctx.fillStyle = 'rgba(247,245,255,0.55)';
    ctx.font = '400 30px "Ko Khalaya", system-ui, sans-serif';
    ctx.fillText(subject, W - 132, 862);
    if (who) {
      ctx.fillStyle = 'rgba(247,245,255,0.4)';
      ctx.font = '400 26px "Ko Khalaya", system-ui, sans-serif';
      ctx.fillText(who, W - 132, 910);
    }

    // footer
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(26,23,18,0.7)';
    ctx.font = '700 34px "Ko Khalaya", system-ui, sans-serif';
    ctx.fillText(brandHost, W - 72, H - 96);
    ctx.fillStyle = 'rgba(26,23,18,0.45)';
    ctx.font = '400 26px "Ko Khalaya", system-ui, sans-serif';
    ctx.fillText('سجّل بالإيميل، في أقل من دقيقة', W - 72, H - 52);

    setUrl(canvas.toDataURL('image/png'));
  }, [pct, score, max, subject, title, passed, who]);

  useEffect(() => {
    if (!open) return;
    setBusy(true);
    draw().finally(() => setBusy(false));
  }, [open, draw]);

  async function share() {
    if (!url) return;
    try {
      const blob = await (await fetch(url)).blob();
      const file = new File([blob], 'kewex-result.png', { type: 'image/png' });
      const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
      if (nav.canShare && nav.canShare({ files: [file] })) {
        await navigator.share({ files: [file], text: passed ? `عدّيتها على ${BRAND.name}` : `محاولة على ${BRAND.name}` });
        return;
      }
      setNote('المتصفح ده مش بيدعم المشاركة المباشرة — الصورة اتنزّلت، ابعتها من معرض الصور.');
    } catch {
      setNote('المشاركة اتلغت.');
    }
  }

  function download() {
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = 'kewex-result.png';
    a.click();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-11 items-center gap-2 rounded-full bg-[linear-gradient(135deg,#244BFF_0%,#5B4BD6_55%,#7656DB_100%)] px-5 text-[12.5px] font-black text-white shadow-[0_12px_28px_-12px_rgba(36,75,255,0.9),inset_0_1px_0_rgba(255,255,255,0.35)] transition-transform duration-200 hover:scale-[1.03] active:scale-[0.96]"
      >
        <Share className="h-4 w-4" strokeWidth={2.2} />
        شارك نتيجتك
      </button>

      {open ? (
        <div className="fixed inset-0 z-[130] flex items-end justify-center sm:items-center" dir="rtl">
          <button type="button" aria-label="إغلاق" onClick={() => setOpen(false)} className="absolute inset-0 bg-black/70 backdrop-blur-[3px]" />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="كارت النتيجة"
            className="relative flex max-h-[92svh] w-full max-w-[400px] flex-col rounded-t-[26px] border border-white/10 bg-[#0d1119]/96 sm:rounded-[26px]"
          >
            <div className="flex shrink-0 items-center justify-between px-4 pb-2 pt-4">
              <p className="text-[13px] font-bold text-[#f7f5ff]">كارت نتيجتك</p>
              <button type="button" onClick={() => setOpen(false)} className="grid h-8 w-8 place-items-center rounded-full bg-white/10 text-[#f7f5ff]" aria-label="إغلاق">
                ×
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-4">
              <canvas ref={canvasRef} width={W} height={H} className="mx-auto block h-auto w-full rounded-[16px]" />
              {note ? <p className="mt-3 text-center text-[11.5px] leading-6 text-[#c9c4e0]">{note}</p> : null}
            </div>
            <div className="flex shrink-0 gap-2 px-4 pb-4 pt-3">
              <button
                type="button"
                onClick={share}
                disabled={busy || !url}
                className="inline-flex h-12 flex-1 items-center justify-center rounded-2xl bg-gradient-to-l from-[#8b7cf6] to-[#5b4bd6] text-[13.5px] font-black text-white disabled:opacity-60"
              >
                {busy ? 'بيتجهّز…' : 'شارك على واتساب'}
              </button>
              <button
                type="button"
                onClick={download}
                disabled={!url}
                className="inline-flex h-12 items-center justify-center rounded-2xl bg-white/[0.08] px-4 text-[12.5px] font-bold text-[#f7f5ff] disabled:opacity-50"
              >
                نزّل الصورة
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
