/* ─────────────────────────────────────────────────────────────────────────────
   Reference-two shell, built to measured fractions of the screen width.
   Basis: 390 css px wide. Measurements from the reference phone, screen 368 px
   wide in the source image, converted at 390/368.
   Geometry only.
   ───────────────────────────────────────────────────────────────────────────── */

export type Ref2ShellProps = {
  header: React.ReactNode;
  search: React.ReactNode;
  rowOne: React.ReactNode;
  rowTwo: React.ReactNode;
  status: React.ReactNode;
  list: React.ReactNode;
  nav: React.ReactNode;
  inset?: number;
};

export function Ref2Shell({ header, search, rowOne, rowTwo, status, list, nav, inset = 0 }: Ref2ShellProps) {
  return (
    <main className="relative mx-auto min-h-dvh w-full max-w-[430px] overflow-x-hidden" style={{ padding: `calc(var(--row-gap) + ${inset}px) var(--page-margin) calc(var(--nav-h) + var(--sp-4))` }}>
      <div className="ref-rise">{header}</div>
      <div className="ref-rise ref-rise-2" style={{ marginTop: 'var(--sp-4)' }}>{search}</div>
      <div className="ref-rise ref-rise-3 grid grid-cols-2" style={{ marginTop: 'var(--row-gap)', gap: 'var(--card-gap)' }}>{rowOne}</div>
      {rowTwo && (
        <div className="ref-rise ref-rise-4 grid grid-cols-2" style={{ marginTop: 'var(--card-gap)', gap: 'var(--card-gap)' }}>{rowTwo}</div>
      )}
      <div className="ref-rise ref-rise-5" style={{ marginTop: 'var(--section-gap)' }}>{status}</div>
      <div className="ref-rise ref-rise-6" style={{ marginTop: 'var(--section-gap-list)' }}>{list}</div>
      {nav}
    </main>
  );
}
