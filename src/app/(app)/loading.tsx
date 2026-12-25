export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-[720px] px-4 pt-6" aria-busy="true" aria-live="polite">
      <div className="kx-glass h-9 w-40 rounded-full opacity-70" />
      <div className="kx-glass mt-5 h-14 w-full rounded-2xl opacity-60" />
      <div className="mt-6 grid grid-cols-2 gap-3">
        <div className="kx-glass h-28 rounded-2xl opacity-50" />
        <div className="kx-glass h-28 rounded-2xl opacity-50" />
        <div className="kx-glass h-28 rounded-2xl opacity-50" />
        <div className="kx-glass h-28 rounded-2xl opacity-50" />
      </div>
      <span className="sr-only">جارٍ التحميل</span>
    </div>
  );
}
