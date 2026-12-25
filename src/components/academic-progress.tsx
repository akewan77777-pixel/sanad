'use client';

/**
 * Academic progress: one card, three rows. The colours follow the app's own
 * palette, and switch to burgundy + champagne gold only while the Christmas
 * mode is on. Same box, same size — nothing here can grow the card.
 */
export function AcademicProgress({
  percent,
  completed,
  lessons,
  opened = 0,
  materials = 0,
  attempts = 0,
  exams = 0,
}: {
  percent: number;
  completed: number;
  lessons: number;
  opened?: number;
  materials?: number;
  attempts?: number;
  exams?: number;
}) {
  const value = Math.max(0, Math.min(100, Math.round(percent)));

  const pieces: string[] = [];
  if (lessons > 0) pieces.push(`${completed} من ${lessons} محاضرة`);
  if (materials > 0) pieces.push(`${opened} من ${materials} ملخص`);
  if (exams > 0) pieces.push(attempts > 0 ? `${attempts} محاولة` : 'مفيش محاولات');
  const breakdown = pieces.join(' · ');

  const line =
    lessons === 0 && materials === 0 && exams === 0
      ? 'لا توجد محاضرات منشورة بعد'
      : value >= 100
        ? 'خلّصت المنهج كله — شوف الاختبارات'
        : value >= 75
          ? 'قربت جدًا، فاضل القليل'
          : value >= 50
            ? 'عدّيت النص، كمّل بنفس النفس'
            : value >= 25
              ? 'ربع الطريق خلص، استمر'
              : value > 0
                ? 'بداية كويسة، خليها عادة'
                : 'ابدأ أول محاضرة، الطريق بيبدأ بخطوة';

  return (
    <div className="kx-acc-card relative overflow-hidden rounded-[26px] p-5">
      <span aria-hidden className="kx-acc-glow pointer-events-none absolute -right-10 -top-14 h-32 w-32 rounded-full" />
      <span aria-hidden className="kx-acc-line pointer-events-none absolute inset-x-0 top-0 h-px" />

      <div className="relative flex items-center justify-between gap-3">
        <span className="flex min-w-0 items-center gap-2">
          <span className="kx-acc-icon relative grid h-8 w-8 shrink-0 place-items-center">
            <svg viewBox="0 0 40 40" className="h-8 w-8" aria-hidden>
              <path d="M20 9 3.5 16.2 20 23.4l16.5-7.2Z" fill="currentColor" />
              <path
                d="M9.5 19.4v6.1c0 2.6 4.7 4.6 10.5 4.6s10.5-2 10.5-4.6v-6.1L20 23.4Z"
                fill="rgba(0,0,0,0.45)"
                stroke="currentColor"
                strokeWidth="0.9"
              />
              <path d="M34.4 17.4v8.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              <circle cx="34.4" cy="27" r="2" fill="currentColor" />
            </svg>
          </span>
          <span className="kx-acc-label truncate text-[12px]">التقدم الأكاديمي</span>
        </span>
        <span className="kx-acc-value num font-display text-[24px] font-black leading-none tabular-nums">{value}%</span>
      </div>

      <div className="kx-acc-track relative mt-3 h-[7px] overflow-hidden rounded-full">
        <div className="kx-acc-fill kx-progress-fill relative h-full rounded-full" style={{ width: `${value}%` }}>
          <span aria-hidden className="kx-progress-shine absolute inset-y-0 w-10 bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.7),transparent)]" />
        </div>
      </div>

      <p className="kx-acc-caption relative mt-3 truncate text-[11.5px]">
        {breakdown || 'لا توجد محاضرات منشورة بعد'}
        {breakdown ? <span className="kx-acc-hint"> · {line}</span> : null}
      </p>
    </div>
  );
}
