'use client';

import { useState } from 'react';
import { CalendarDots } from './icons/CalendarDots';
import { Plus } from './icons/Plus';
import { addExamDate } from '../app/(app)/me/actions';

/**
 * The date he picks is converted to an exact instant in the phone's own
 * timezone, so a Cairo exam is never stored two hours off.
 */
export function ExamDateForm({ subjects }: { subjects: { id: string; name_ar: string }[] }) {
  const [open, setOpen] = useState(false);
  const [iso, setIso] = useState('');

  return (
    <div>
      {open ? (
        <form action={addExamDate} className="glass rounded-[22px] p-4">
          <input type="hidden" name="examAt" value={iso} />
          <div className="grid gap-2.5 sm:grid-cols-2">
            <label className="block">
              <span className="text-[10.5px] text-ivory/50">اسم الامتحان</span>
              <input
                name="title"
                required
                maxLength={120}
                placeholder="امتحان المحاسبة المالية"
                className="mt-1 h-10 w-full rounded-xl border border-tint/15 bg-transparent px-3 text-[12.5px] text-ivory outline-none placeholder:text-ivory/25 focus:border-lime"
              />
            </label>
            <label className="block">
              <span className="text-[10.5px] text-ivory/50">المادة (اختياري)</span>
              <select name="subjectId" className="mt-1 h-10 w-full rounded-xl border border-tint/15 bg-obsidian px-2 text-[12.5px] text-ivory outline-none focus:border-lime">
                <option value="">بدون مادة</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name_ar}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-[10.5px] text-ivory/50">تاريخ ووقت الامتحان</span>
              <input
                type="datetime-local"
                required
                onChange={(e) => setIso(e.target.value ? new Date(e.target.value).toISOString() : '')}
                className="mt-1 h-10 w-full rounded-xl border border-tint/15 bg-transparent px-3 text-[12.5px] text-ivory outline-none focus:border-lime"
              />
            </label>
            <label className="block">
              <span className="text-[10.5px] text-ivory/50">فكّرني قبلها بـ</span>
              <select name="remindHours" defaultValue="24" className="mt-1 h-10 w-full rounded-xl border border-tint/15 bg-obsidian px-2 text-[12.5px] text-ivory outline-none focus:border-lime">
                <option value="2">ساعتين</option>
                <option value="6">٦ ساعات</option>
                <option value="12">١٢ ساعة</option>
                <option value="24">يوم</option>
                <option value="48">يومين</option>
                <option value="168">أسبوع</option>
              </select>
            </label>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <button type="submit" className="inline-flex h-10 items-center gap-1.5 rounded-full bg-lime px-4 text-[12.5px] font-semibold text-obsidian">
              <Plus className="h-4 w-4" strokeWidth={2.2} /> احفظ الامتحان
            </button>
            <button type="button" onClick={() => setOpen(false)} className="text-[11.5px] text-ivory/45">
              إلغاء
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex h-10 items-center gap-2 rounded-2xl border border-tint/15 px-3.5 text-[12.5px] text-ivory/70 transition-colors hover:border-lime dark:border-ivory/20 dark:text-ivory/70"
        >
          <CalendarDots className="h-4 w-4" strokeWidth={1.7} /> ضيف امتحان
        </button>
      )}
    </div>
  );
}
