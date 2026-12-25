'use client';

import { Bar, BarChart, BarXAxis, ChartTooltip, Grid } from './bar-chart';

/** Real monthly attempts from the database: one bar per month, nothing invented. */
export function MonthlyAttemptsChart({
  data,
  total,
  lastMonth,
}: {
  data: { month: string; n: number }[];
  total: number;
  lastMonth: string;
}) {
  return (
    <div className="glass rounded-[24px] p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[12px] tracking-[0.16em] text-ivory/45">المحاولات شهريًا</h2>
        <span className="rounded-full border border-tint/[0.12] px-2.5 py-1 text-[10px] text-ivory/50">آخر ٦ شهور</span>
      </div>
      <div className="mt-6">
        <BarChart ariaLabel="المحاولات شهريًا" aspectRatio="16 / 7" data={data} xDataKey="month">
          <Grid horizontal />
          <Bar dataKey="n" label="محاولة" />
          <BarXAxis />
          <ChartTooltip />
        </BarChart>
      </div>
      <p className="num mt-3 text-[10.5px] leading-6 text-ivory/40">
        {total} محاولة مسجّلة، كلها في {lastMonth}. الأعمدة بتكبر لوحدها مع أول محاولة في كل شهر.
      </p>
    </div>
  );
}
