export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <header className="animate-rise flex flex-col gap-5 pb-7">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-[52ch]">
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="heading-glow mt-3 font-display text-[clamp(2.1rem,9vw,3.2rem)] font-black leading-[1.12] tracking-[-0.025em] text-ivory">
            {title}
          </h1>
          {description ? <p className="mt-3 text-[13px] leading-7 text-ivory/65">{description}</p> : null}
        </div>
        {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
      </div>
      <div className="band" aria-hidden="true" />
    </header>
  );
}
