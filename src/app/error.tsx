'use client';

import { useEffect } from 'react';
import { isChunkError, recoverStaleBundleOnce } from '../lib/stale-bundle';

/**
 * Root boundary for the signed-out pages (login, landing, password reset).
 * Without it a server error there falls through to a bare Next.js error page.
 */
export default function RootError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('root-error', error.message, error.digest ?? '');
    // any error here may be a shell that no longer matches the deploy: clear the
    // caches and reload once (guarded inside), whatever the message says
    if (isChunkError(error) || true) recoverStaleBundleOnce();
  }, [error]);

  return (
    <div className="grid min-h-[100svh] place-items-center bg-[#08080D] px-5" dir="rtl">
      <div className="w-full max-w-[440px] rounded-[26px] border border-white/10 bg-white/[0.03] p-6 text-center">
        <p className="text-[19px] font-black text-[#F4F1FB]">تعذّر تحميل الصفحة</p>
        <p className="mt-2 text-[12.5px] leading-7 text-[#B9B3CE]">
          حصل خلل مؤقت. جرّب تحميل الصفحة تاني — بياناتك وحسابك مش متأثرين.
        </p>
        {error.digest ? <p className="mt-2 text-[10.5px] text-[#B9B3CE]/50">رمز الخطأ {error.digest}</p> : null}
        <div className="mt-5 flex items-center justify-center gap-2">
          <a
            href="/"
            className="rounded-2xl bg-gradient-to-l from-[#7656DB] to-[#244BFF] px-5 py-2.5 text-[12.5px] font-bold text-white"
          >
            إعادة المحاولة
          </a>
          <a
            href="/"
            onClick={() => {
              reset();
            }}
            className="rounded-2xl border border-white/15 px-5 py-2.5 text-[12.5px] text-[#B9B3CE]"
          >
            تحميل من جديد
          </a>
        </div>
      </div>
    </div>
  );
}
