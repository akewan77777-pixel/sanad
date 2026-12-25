/* ─────────────────────────────────────────────────────────────────────────────
   Reference shell — the division is a vertical rhythm of blocks, not a spine.
   Header strip, wide hero, two actions, two stat cards, a titled list, the nav.
   Geometry only: the content lives in page.tsx and never moves when this is
   swapped for another shell.
   ───────────────────────────────────────────────────────────────────────────── */

export type RefShellProps = {
  header: React.ReactNode;
  hero: React.ReactNode;
  actions: React.ReactNode;
  stats: React.ReactNode;
  list: React.ReactNode;
  nav: React.ReactNode;
};

export function RefShell({ header, hero, actions, stats, list, nav }: RefShellProps) {
  return (
    <main className="relative mx-auto min-h-dvh w-full max-w-[430px] overflow-x-hidden pb-[104px]">
      <div className="ref-rise px-4 pt-5">{header}</div>
      <div className="ref-rise ref-rise-2 mt-5 px-4">{hero}</div>
      <div className="ref-rise ref-rise-3 mt-3 grid grid-cols-2 gap-3 px-4">{actions}</div>
      <div className="ref-rise ref-rise-4 mt-3 grid grid-cols-2 gap-3 px-4">{stats}</div>
      <div className="ref-rise ref-rise-5 mt-7">{list}</div>
      {nav}
    </main>
  );
}
