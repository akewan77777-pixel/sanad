'use client';

import { useEffect } from 'react';
import Link from 'next/link';

/** Admin pages fail loudly but keep the dashboard shell usable. */
export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('admin-error', error.message, error.digest ?? '');
  }, [error]);

  return (
    <div className="mx-auto mt-14 max-w-[520px] rounded-[26px] border border-ivory/10 bg-ivory/[0.03] p-6 text-center">
      <p className="font-display text-[19px] font-black text-ivory">لوحة الإدارة مش قادرة تعرض الصفحة</p>
      <p className="mt-2 text-[12.5px] leading-7 text-ivory/60">
        حصل خلل وقت تحميل البيانات. جرّب تاني، ولو المشكلة كررت معاك ابعتلنا رمز الخطأ اللي تحت.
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
        <Link href="/admin" className="rounded-2xl border border-ivory/15 px-5 py-2.5 text-[12.5px] text-ivory/70">
          نظرة عامة
        </Link>
      </div>
    </div>
  );
}
