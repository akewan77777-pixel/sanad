'use client';

import { useEffect, useState } from 'react';

const MIN_CHROME = 80;

/**
 * Two safety nets so nobody ever stares at a blank screen:
 * an unsupported browser gets a clear upgrade message, and an uncaught client
 * error gets a visible notice instead of silence.
 */
export function BrowserGuard() {
  const [outdated, setOutdated] = useState(false);
  const [crashed, setCrashed] = useState(false);

  useEffect(() => {
    const ua = navigator.userAgent;
    const chrome = ua.match(/Chrome\/(\d+)/);
    const android = ua.match(/Android (\d+)/);
    const tooOldChrome = chrome ? Number(chrome[1]) < MIN_CHROME : false;
    const tooOldAndroid = android ? Number(android[1]) < 8 : false;
    if (tooOldChrome || tooOldAndroid) setOutdated(true);

    const onError = () => setCrashed(true);
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onError);
    return () => {
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onError);
    };
  }, []);

  if (!outdated && !crashed) return null;

  return (
    <div className="fixed inset-x-3 top-3 z-[999] rounded-2xl border border-[#E5A0C6]/40 bg-[#1A1A2B] p-4 text-center shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9)]">
      <p className="font-display text-[14px] font-black text-ivory">
        {outdated ? 'متصفحك قديم' : 'حدث خطأ غير متوقع'}
      </p>
      <p className="mt-1.5 text-[12px] leading-6 text-ivory/70">
        {outdated
          ? 'حدّث متصفح Chrome من متجر Play، ثم أعد فتح الصفحة.'
          : 'أعد تحميل الصفحة. لو تكرر الخطأ، حدّث المتصفح أو جرّب متصفحًا آخر.'}
      </p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="mt-3 rounded-full bg-[linear-gradient(120deg,#244BFF,#7656DB)] px-5 py-2 text-[12px] font-bold text-ivory"
      >
        إعادة التحميل
      </button>
    </div>
  );
}
