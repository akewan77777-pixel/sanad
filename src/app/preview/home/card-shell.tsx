/* ─────────────────────────────────────────────────────────────────────────────
   Card shell — the fullness of the reference: filled rounded blocks, a wide
   hero, two actions, two stat cards, a band, a titled list, a floating nav.
   Geometry only; content lives in page.tsx.
   ───────────────────────────────────────────────────────────────────────────── */

export type CardShellProps = {
  header: React.ReactNode;
  hero: React.ReactNode;
  actions: React.ReactNode;
  stats: React.ReactNode;
  band: React.ReactNode;
  list: React.ReactNode;
  nav: React.ReactNode;
};

export function CardShell({ header, hero, actions, stats, band, list, nav }: CardShellProps) {
  return (
    <main className="relative mx-auto min-h-dvh w-full max-w-[430px] overflow-x-hidden pb-[112px]">
      <div className="ref-rise px-4 pt-5">{header}</div>
      <div className="ref-rise ref-rise-2 mt-5 px-4">{hero}</div>
      <div className="ref-rise ref-rise-3 mt-3 grid grid-cols-2 gap-3 px-4">{actions}</div>
      <div className="ref-rise ref-rise-4 mt-3 grid grid-cols-2 gap-3 px-4">{stats}</div>
      <div className="ref-rise ref-rise-5 mt-3 px-4">{band}</div>
      <div className="ref-rise ref-rise-6 mt-7">{list}</div>
      {nav}
    </main>
  );
}
