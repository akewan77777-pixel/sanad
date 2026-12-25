'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowLeft } from '../icons/ArrowLeft';
import { bulkExams, deleteExamFast, toggleExamPublish } from '../../lib/admin-actions';

export type ExamRow = {
  id: string;
  title: string;
  subject_name: string;
  kind_label: string;
  is_published: boolean;
  questions: string;
  attempts_all: string;
  graded: string;
  created: string;
  status_label: string;
  status_class: string;
};

/**
 * قائمة الاختبارات بالأزرار الكبيرة: تحديد متعدد، نشر/إخفاء/حذف بضغطة،
 * وحذف فوري مع تراجع — من غير ما تفتح الاختبار.
 */
export function ExamsList({ rows, canDelete, back }: { rows: ExamRow[]; canDelete: boolean; back: string }) {
  const [selected, setSelected] = useState<string[]>([]);
  const [confirming, setConfirming] = useState<string | null>(null);
  const allOn = rows.length > 0 && selected.length === rows.length;
  const ids = selected.join(',');

  const toggle = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  return (
    <div>
      {/* شريط التحكم */}
      <div className="mb-3 flex flex-wrap items-center gap-2 rounded-[20px] border border-ivory/10 bg-tint/[0.04] px-3 py-2.5">
        <button
          type="button"
          onClick={() => setSelected(allOn ? [] : rows.map((r) => r.id))}
          className="h-11 shrink-0 rounded-full border border-ivory/15 px-4 text-[12.5px] font-semibold text-ivory/75 transition-colors hover:border-lavender/50 hover:text-ivory"
        >
          {allOn ? 'إلغاء التحديد' : 'تحديد الكل'}
        </button>

        <span className="num shrink-0 rounded-full bg-tint/[0.06] px-3 py-1 text-[11.5px] text-ivory/55">
          {selected.length} محدد
        </span>

        <div className="flex flex-1 flex-wrap items-center gap-2">
          <form action={bulkExams}>
            <input type="hidden" name="mode" value="publish" />
            <input type="hidden" name="all" value="1" />
            <input type="hidden" name="back" value={back} />
            <button
              type="submit"
              className="h-11 rounded-full bg-lime/20 px-4 text-[12.5px] font-bold text-ivory transition-colors hover:bg-lime/30"
            >
              نشر الكل
            </button>
          </form>
          <form action={bulkExams}>
            <input type="hidden" name="mode" value="hide" />
            <input type="hidden" name="all" value="1" />
            <input type="hidden" name="back" value={back} />
            <button
              type="submit"
              className="h-11 rounded-full border border-ivory/15 px-4 text-[12.5px] font-bold text-ivory/75 transition-colors hover:border-ivory/35 hover:text-ivory"
            >
              إخفاء الكل
            </button>
          </form>

          {selected.length > 0 ? (
            <>
              <form action={bulkExams}>
                <input type="hidden" name="mode" value="publish" />
                <input type="hidden" name="ids" value={ids} />
                <input type="hidden" name="back" value={back} />
                <button
                  type="submit"
                  className="h-11 rounded-full border border-lime/35 bg-lime/10 px-4 text-[12.5px] font-semibold text-ivory"
                >
                  نشر المحدد ({selected.length})
                </button>
              </form>
              <form action={bulkExams}>
                <input type="hidden" name="mode" value="hide" />
                <input type="hidden" name="ids" value={ids} />
                <input type="hidden" name="back" value={back} />
                <button
                  type="submit"
                  className="h-11 rounded-full border border-ivory/15 px-4 text-[12.5px] font-semibold text-ivory/75"
                >
                  إخفاء المحدد
                </button>
              </form>
              {canDelete ? (
                <form action={bulkExams}>
                  <input type="hidden" name="mode" value="delete" />
                  <input type="hidden" name="ids" value={ids} />
                  <input type="hidden" name="back" value={back} />
                  <button
                    type="submit"
                    className="h-11 rounded-full border border-red-400/35 bg-red-500/15 px-4 text-[12.5px] font-bold text-red-500"
                  >
                    حذف المحدد ({selected.length})
                  </button>
                </form>
              ) : null}
            </>
          ) : null}
        </div>
      </div>

      <ul className="space-y-2.5">
        {rows.map((e) => {
          const on = selected.includes(e.id);
          return (
            <li key={e.id}>
              <div
                className={`glass rounded-[22px] px-3 py-3 transition-colors sm:px-4 ${
                  on ? 'border-lavender/45' : 'hover:border-lavender/25'
                }`}
              >
                <div dir="rtl" className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => toggle(e.id)}
                    aria-pressed={on}
                    aria-label={on ? 'إلغاء تحديد الاختبار' : 'تحديد الاختبار'}
                    className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl border text-[15px] transition-colors ${
                      on ? 'border-lavender bg-lavender text-white' : 'border-ivory/20 text-transparent hover:border-lavender/50'
                    }`}
                  >
                    ✓
                  </button>

                  <Link href={`/admin/exams/${e.id}`} className="group flex min-w-0 flex-1 items-center gap-3">
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        {/* لو العنوان قصير جدًا (حرف واحد مثلًا) بنكتب اسم المادة كعنوان كبير
                            وبنوضّح إن الاختبار نفسه لسه من غير عنوان — من غير ما نألف عنوان. */}
                        <span className="text-[15px] font-semibold leading-6 text-ivory">
                          {e.title.trim().length >= 3 ? e.title : e.subject_name}
                        </span>
                        {e.title.trim().length < 3 ? (
                          <span className="rounded-full border border-amber-400/40 bg-amber-400/10 px-2 py-0.5 text-[10px] text-amber-700">
                            الاختبار من غير عنوان
                          </span>
                        ) : null}
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] ${e.status_class}`}>{e.status_label}</span>
                      </span>
                      <span className="num mt-1 block text-[11px] text-muted">
                        {e.subject_name} · {e.kind_label} · {e.questions} سؤال · {e.attempts_all} محاولة
                        {Number(e.graded) > 0 ? ` · ${e.graded} مصححة` : ''} · {e.created}
                      </span>
                    </span>
                    <ArrowLeft className="h-4 w-4 text-muted transition-transform group-hover:-translate-x-0.5" strokeWidth={1.8} />
                  </Link>
                </div>

                <div dir="rtl" className="mt-2.5 flex flex-wrap items-center justify-start gap-2 border-t border-ivory/[0.06] pt-2.5">
                  <form action={toggleExamPublish}>
                    <input type="hidden" name="id" value={e.id} />
                    <button
                      type="submit"
                      className={`h-11 rounded-full px-4 text-[12.5px] font-bold transition-colors ${
                        e.is_published
                          ? 'border border-ivory/15 text-ivory/70 hover:border-ivory/35 hover:text-ivory'
                          : 'bg-lime/20 text-ivory hover:bg-lime/30'
                      }`}
                    >
                      {e.is_published ? 'إخفاء' : 'نشر'}
                    </button>
                  </form>

                  <Link
                    href={`/admin/exams/${e.id}`}
                    className="inline-flex h-11 items-center rounded-full border border-ivory/15 px-4 text-[12.5px] font-semibold text-ivory/70 transition-colors hover:border-lavender/45 hover:text-ivory"
                  >
                    تعديل الأسئلة
                  </Link>

                  {canDelete ? (
                    confirming === e.id ? (
                      <form action={deleteExamFast} className="flex items-center gap-2">
                        <input type="hidden" name="id" value={e.id} />
                        <input type="hidden" name="back" value={back} />
                        <button type="submit" className="h-11 rounded-full bg-red-500/85 px-4 text-[12.5px] font-bold text-white">
                          احذف خلاص
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirming(null)}
                          className="h-11 rounded-full border border-ivory/15 px-4 text-[12.5px] text-ivory/60"
                        >
                          إلغاء
                        </button>
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirming(e.id)}
                        className="h-11 rounded-full border border-red-400/30 px-4 text-[12.5px] font-semibold text-red-500 transition-colors hover:border-red-400/60 hover:text-red-600"
                      >
                        حذف
                      </button>
                    )
                  ) : null}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
