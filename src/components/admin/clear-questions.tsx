'use client';

import { useState } from 'react';
import { clearExamQuestions } from '../../lib/admin-actions';

/**
 * حذف كل أسئلة الاختبار من أعلى الصفحة. الضغط الأول بيفتح تأكيد، والتأكيد
 * بيكتب فيه اسم الاختبار — عشان مفيش مسح بالغلط لمية سؤال.
 */
export function ClearQuestionsButton({ examId, title, total }: { examId: string; title: string; total: number }) {
  const [open, setOpen] = useState(false);

  if (!total) return null;

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-red-500/40 bg-red-500/10 px-3.5 text-[11.5px] font-semibold text-red-200 transition-colors hover:bg-red-500/20"
      >
        حذف كل الأسئلة ({total})
      </button>
    );
  }

  return (
    <form action={clearExamQuestions} className="w-full rounded-2xl border border-red-500/30 bg-red-500/[0.06] p-3">
      <input type="hidden" name="examId" value={examId} />
      <p className="text-[11.5px] leading-6 text-ivory/70">
        هيتحذف <b className="num">{total}</b> سؤال نهائيًا من الاختبار ومن الداتابيز، وكل إجابات الطلبة عليهم.
        عشان تأكّد اكتب اسم الاختبار: <span className="rounded bg-tint/[0.1] px-1.5 py-0.5 text-ivory">{title}</span>
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <input
          name="confirm"
          autoFocus
          placeholder={title}
          aria-label="اسم الاختبار للتأكيد"
          className="h-9 min-w-0 flex-1 rounded-xl bg-tint/[0.08] px-3 text-[12px] text-ivory placeholder:text-ivory/30 focus:outline-none"
        />
        <button type="submit" className="inline-flex h-9 items-center rounded-full bg-red-500 px-4 text-[11.5px] font-bold text-white">
          أيوه امسح الكل
        </button>
        <button type="button" onClick={() => setOpen(false)} className="h-9 px-2 text-[11.5px] text-ivory/50">
          إلغاء
        </button>
      </div>
    </form>
  );
}
