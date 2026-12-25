/* ─────────────────────────────────────────────────────────────────────────────
   Shell C — «العمود». The only file that decides where anything sits.
   A different shell (A's diagonal, B's overprint) implements the same props,
   so the content in page.tsx never moves: swap this file, nothing else.
   ───────────────────────────────────────────────────────────────────────────── */

export type ShellProps = {
  mark: React.ReactNode;      // the seal, top of the column
  rail: React.ReactNode;      // the subject + its counts, inside the column
  date: React.ReactNode;      // derived weekday, top of the field
  hero: React.ReactNode;      // greeting + subline
  figures: React.ReactNode;   // the counts, in the field
  breakout: React.ReactNode;  // the figure that breaks across the column edge
  tail: React.ReactNode;      // the honest next-step line
  action: React.ReactNode;    // the action
  nav: React.ReactNode;       // bottom navigation
};

export function ShellC({ mark, rail, date, hero, figures, breakout, tail, action, nav }: ShellProps) {
  return (
    <main className="relative mx-auto min-h-dvh w-full max-w-[430px] overflow-hidden bg-field text-paper">
      {/* the column */}
      <aside className="absolute inset-y-0 left-0 w-[126px] overflow-hidden border-r-2 border-primary bg-paper text-field">
        <div className="absolute inset-x-0 top-6 flex justify-center pr-1 text-primary">{mark}</div>
        <div className="absolute inset-x-0 bottom-[4.75rem] top-[10.5rem] flex flex-col">{rail}</div>
      </aside>

      {/* the figure that breaks out across the column edge */}
      <div className="absolute left-[50px] top-[25rem] z-10 w-[178px]">{breakout}</div>

      {/* the field */}
      <div className="relative ml-[126px] flex min-h-dvh flex-col pb-[66px]">
        <div className="relative flex-1">
          {date}
          {hero}
          {figures}
          <div className="h-[9.5rem]" />
          {tail}
        </div>
        {action}
      </div>

      {nav}
    </main>
  );
}
