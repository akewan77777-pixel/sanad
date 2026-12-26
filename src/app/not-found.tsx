import { BRAND } from '@/lib/brand';
import Link from 'next/link';

/** 404: Arabic, on-brand, and always with a way back. */
export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[100svh] w-full max-w-[560px] flex-col items-center justify-center px-5 py-16 text-center">
      <div className="w-full rounded-[34px] border border-tint/10 bg-tint/[0.04] p-8 sm:p-10">
        <p className="num text-[68px] font-black leading-none tracking-[-0.04em] text-ivory/15" dir="ltr">
          404
        </p>
        <h1 className="mt-3 font-display text-[24px] font-black leading-[1.6] text-ivory">
          هذه الصفحة غير موجودة
        </h1>
        <p className="mt-3 text-[13px] leading-8 text-ivory/55">
          الرابط الذي فتحته غير صحيح، أو أن المحتوى نُقل إلى مكان آخر. ارجع إلى الرئيسية وابدأ من هناك.
        </p>
        <div className="mt-7 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/"
            className="inline-flex h-12 items-center justify-center rounded-full bg-lime px-7 text-[13.5px] font-bold text-obsidian transition-colors duration-300 hover:bg-lime-soft"
          >
            العودة إلى الرئيسية
          </Link>
          <Link
            href="/subjects"
            className="inline-flex h-12 items-center justify-center rounded-full border border-tint/15 px-7 text-[13.5px] font-bold text-ivory/70 transition-colors duration-300 hover:text-ivory"
          >
            المواد الدراسية
          </Link>
        </div>
      </div>
      <p className="mt-6 text-[11px] text-ivory/30">{BRAND.fullName}</p>
    </main>
  );
}
