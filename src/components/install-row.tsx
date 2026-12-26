'use client';

import { Download } from './icons/Download';

/**
 * The quiet way back to the invitation.
 *
 * The sheet only appears by itself once, after the student has opened something.
 * If they waved it away, this row is how they find it again - it asks for the
 * same sheet rather than being a second, different install screen.
 */
export function InstallRow() {
  return (
    <section className="glass gloss relative mt-10 overflow-hidden rounded-[28px] p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="heading-glow font-display text-[19px] font-black text-ivory">ثبّت التطبيق</h2>
          <p className="mt-1.5 text-[11.5px] leading-6 text-muted">على الشاشة الرئيسية، من غير شريط المتصفح، وبيوصلك الإشعارات.</p>
        </div>
      </div>
      <button
        type="button"
        onClick={() => window.dispatchEvent(new Event('kewex:install'))}
        className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl border border-tint/15 text-[12.5px] text-ivory/85 transition-colors hover:border-lime"
      >
        <Download className="h-4 w-4" strokeWidth={2} />
        اعرض خطوات التثبيت
      </button>
    </section>
  );
}
