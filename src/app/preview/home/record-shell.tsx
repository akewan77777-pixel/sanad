/* ─────────────────────────────────────────────────────────────────────────────
   Record shell — the same rhythm the brief asks for, but the page is a sheet,
   not a stack of cards. Blocks are separated by rules that run edge to edge;
   nothing floats, nothing is filled behind the content.
   Geometry only.
   ───────────────────────────────────────────────────────────────────────────── */

export type RecordShellProps = {
  header: React.ReactNode;
  hero: React.ReactNode;
  actions: React.ReactNode;
  stats: React.ReactNode;
  list: React.ReactNode;
  nav: React.ReactNode;
};

export function RecordShell({ header, hero, actions, stats, list, nav }: RecordShellProps) {
  return (
    <main className="relative mx-auto min-h-dvh w-full max-w-[430px] overflow-x-hidden pb-[96px]">
      <header className="ref-rise px-5 pt-6">{header}</header>

      <div className="ref-rise ref-rise-2 mt-6 h-px w-full bg-border" />

      <section className="ref-rise ref-rise-2 px-5 pt-7">{hero}</section>

      <div className="ref-rise ref-rise-3 mt-7 grid grid-cols-2 gap-3 px-5">{actions}</div>

      <div className="ref-rise ref-rise-4 mt-7 h-px w-full bg-border" />
      <section className="ref-rise ref-rise-4 grid grid-cols-[1fr_1px_1fr]">
        {stats}
      </section>
      <div className="h-px w-full bg-border" />

      <div className="ref-rise ref-rise-5 pt-6">{list}</div>

      {nav}
    </main>
  );
}
