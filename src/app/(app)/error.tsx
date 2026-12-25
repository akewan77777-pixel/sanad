'use client';

import { useEffect } from 'react';

/** Page-level boundary: the shell stays, the page explains itself and can retry. */
export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('page-error', error.message, error.digest ?? '');
  }, [error]);

  return (
    <div className="mx-auto mt-16 max-w-[520px] rounded-[26px] border border-ivory/10 bg-ivory/[0.03] p-6 text-center">
      <p className="font-display text-[19px] font-black text-ivory">تعذّر عرض هذه الصفحة</p>
      <p className="mt-2 text-[12.5px] leading-7 text-ivory/60">
        حدث خلل أثناء تحميل بيانات الصفحة. المحاولة مرة أخرى تعيد التحميل من الخادم، وبياناتك لم تتأثر.
      </p>
      {error.digest ? <p className="num mt-2 text-[10.5px] text-ivory/30">رمز الخطأ {error.digest}</p> : null}
      <div className="mt-5 flex items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => reset()}
          className="rounded-2xl bg-gradient-to-l from-plum to-[#244BFF] px-5 py-2.5 text-[12.5px] font-bold text-white"
        >
          إعادة المحاولة
        </button>
        <button
          type="button"
          onClick={() => window.location.assign('/home')}
          className="rounded-2xl border border-ivory/15 px-5 py-2.5 text-[12.5px] text-ivory/70"
        >
          الرئيسية
        </button>
      </div>
    </div>
  );
}
