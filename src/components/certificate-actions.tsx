'use client';

import { useRef, useState } from 'react';

type Props = { student: string; subject: string; pct: number; grade: string; date: string };

/**
 * «نزّل الشهادة» بيرسم نفس القالب (صورة أحمد المرجعية) على canvas بنفس
 * إحداثيات الحقول في الصفحة، فالملف اللي بيوصله هو الشهادة نفسها.
 */
export function CertificateActions({ student, subject, pct, grade, date }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [busy, setBusy] = useState(false);

  async function download() {
    setBusy(true);
    try {
      await (document as Document & { fonts?: FontFaceSet }).fonts?.ready;

      const S = 2048;
      const canvas = canvasRef.current ?? document.createElement('canvas');
      canvas.width = S;
      canvas.height = S;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const load = async (src: string) => {
        const img = new Image();
        img.src = src;
        await img.decode().catch(() => null);
        return img;
      };

      const bg = await load('/textures/cert-template.png');
      if (bg.naturalWidth) ctx.drawImage(bg, 0, 0, S, S);
      else {
        ctx.fillStyle = '#efe2c6';
        ctx.fillRect(0, 0, S, S);
      }

      const cx = S / 2;
      const ink = '#221809';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // الاسم
      const nameSize = student.length > 18 ? 90 : student.length > 12 ? 107 : 123;
      ctx.fillStyle = ink;
      ctx.font = `700 ${nameSize}px "Thmanyah Display AR", serif`;
      ctx.fillText(student, cx, S * 0.357);

      // سطر التهنئة
      const congrat = `نهنّئك بحرارة على نتيجتك وتفوّقك في «اختبار ${subject}»، مادة «${subject}».`;
      const lineSize = congrat.length > 64 ? 41 : congrat.length > 52 ? 45 : 49;
      ctx.fillStyle = '#2b2016';
      ctx.font = `400 ${lineSize}px "Thmanyah Text AR", serif`;
      ctx.fillText(congrat, cx, S * 0.45);

      // النتيجة والتقدير
      ctx.fillStyle = ink;
      ctx.font = '700 66px "Thmanyah Text AR", serif';
      ctx.fillText(`النتيجة: ${pct}% (تقدير: ${grade})`, cx, S * 0.518);

      // التاريخ
      ctx.fillStyle = '#3a2c1b';
      ctx.font = '400 43px "Thmanyah Text AR", serif';
      ctx.fillText(date, S * 0.786, S * 0.853);

      // الـQR جوه الإطار المزخرف
      const svg = document.querySelector('.cf-qr svg');
      if (svg) {
        const xml = new XMLSerializer().serializeToString(svg);
        const img = new Image();
        img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`;
        await img.decode().catch(() => null);
        ctx.drawImage(img, S * 0.175, S * 0.72, S * 0.102, S * 0.1035);
      }

      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `kewex-certificate-${pct}.png`;
      a.click();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-5 flex flex-wrap items-center justify-center gap-2 print:hidden">
      <button
        type="button"
        onClick={download}
        disabled={busy}
        className="rounded-full bg-[linear-gradient(145deg,#244BFF,#7656DB)] px-5 py-2.5 text-[12px] font-bold text-white disabled:opacity-60"
      >
        {busy ? 'بنزّل...' : 'نزّل الشهادة صورة'}
      </button>
      <button
        type="button"
        onClick={() => window.print()}
        className="rounded-full border border-ivory/15 px-5 py-2.5 text-[12px] text-ivory/70"
      >
        اطبعها PDF
      </button>
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
