'use client';

import { useState } from 'react';
import { deleteExam, deleteSubject, toggleExamPublish, toggleSubjectPublish } from '../../lib/admin-actions';

type Props = {
  kind: 'subject' | 'exam';
  id: string;
  published: boolean;
  canDelete: boolean;
};

/**
 * زرارين صغيرين على كل سطر في القوائم: إخفاء/نشر، وحذف بتأكيد في نفس المكان —
 * من غير ما تفتح العنصر عشان تمسحه.
 */
export function RowActions({ kind, id, published, canDelete }: Props) {
  const [confirming, setConfirming] = useState(false);
  const toggle = kind === 'subject' ? toggleSubjectPublish : toggleExamPublish;
  const remove = kind === 'subject' ? deleteSubject : deleteExam;

  return (
    <div className="flex shrink-0 items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
      <form action={toggle}>
        <input type="hidden" name="id" value={id} />
        <button
          type="submit"
          className="h-8 rounded-full border border-tint/15 px-2.5 text-[10.5px] text-ivory/60 transition-colors hover:border-lavender/40 hover:text-ivory"
        >
          {published ? 'إخفاء' : 'نشر'}
        </button>
      </form>

      {canDelete ? (
        confirming ? (
          <form action={remove} className="flex items-center gap-1">
            <input type="hidden" name="id" value={id} />
            <button type="submit" className="h-8 rounded-full bg-red-500/85 px-2.5 text-[10.5px] font-bold text-white">
              احذف
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="h-8 rounded-full border border-tint/15 px-2.5 text-[10.5px] text-ivory/50"
            >
              إلغاء
            </button>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="h-8 rounded-full border border-red-400/20 px-2.5 text-[10.5px] text-red-300/70 transition-colors hover:border-red-400/50 hover:text-red-300"
          >
            حذف
          </button>
        )
      ) : null}
    </div>
  );
}
