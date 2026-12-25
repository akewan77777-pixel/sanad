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
};

export function Ref2Shell({ header, search, rowOne, rowTwo, status, list, nav }: Ref2ShellProps) {
  return (
    <main className="relative mx-auto min-h-dvh w-full max-w-[430px] overflow-x-hidden px-5 pb-[108px] pt-[18px]">
      <div className="ref-rise">{header}</div>
      <div className="ref-rise ref-rise-2 mt-[14px]">{search}</div>
      <div className="ref-rise ref-rise-3 mt-[19px] grid grid-cols-2 gap-[9px]">{rowOne}</div>
      <div className="ref-rise ref-rise-4 mt-[9px] grid grid-cols-2 gap-[9px]">{rowTwo}</div>
      <div className="ref-rise ref-rise-5 mt-[24px]">{status}</div>
      <div className="ref-rise ref-rise-6 mt-[24px]">{list}</div>
      {nav}
    </main>
  );
}
