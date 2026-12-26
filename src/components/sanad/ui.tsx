import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';

/* ─────────────────────────────────────────────────────────────────────────────
   سند — the student screens, built from the design system only.
   Every number here is a token from sanad.css; no component carries a pixel.
   Geometry: 390 basis, 4 px grid, card fill one step off the ground.
   ───────────────────────────────────────────────────────────────────────────── */

const AR = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
/* counts inside Arabic sentences use Arabic-Indic digits; big figures use the
   Latin display face (.sanad-fig), the same split the reference uses. */
export const ar = (n: number) => String(n).replace(/\d/g, (d) => AR[Number(d)]);

export const nameInk: CSSProperties = {
  color: '#FFFFFF',
  fontWeight: 700,
  fontFamily: "'SanadBold', 'SanadDisplay', system-ui, sans-serif",
  overflowWrap: 'normal',
  wordBreak: 'normal',
  hyphens: 'none',
};

export function Obj({ name, size = 'var(--object)', style }: { name: string; size?: string; style?: CSSProperties }) {
  return (
    <span
      className="sanad-object shrink-0 select-none"
      aria-hidden
      style={{ width: size, height: size, ['--obj' as string]: `url(/icons/${name}.webp)`, ...style }}
    />
  );
}

export function Arrow({ ink = 'var(--disc-dark-ink)' }: { ink?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke={ink} strokeWidth="1.7" strokeLinecap="square"
      style={{ width: 'var(--arrow)', height: 'var(--arrow)' }}>
      <path d="M6.5 17.5 17.5 6.5" />
      <path d="M8 6.5h9.5V16" />
    </svg>
  );
}

export function Disc({ tone = 'dark', size = 'var(--disc)', children, className }: {
  tone?: 'dark' | 'blue' | 'grey'; size?: string; children?: ReactNode; className?: string;
}) {
  const bg = tone === 'blue' ? 'var(--disc-blue)' : tone === 'grey' ? 'var(--disc-grey)' : 'var(--disc-dark)';
  const ink = tone === 'blue' ? 'var(--disc-blue-ink)' : '#FFFFFF';
  return (
    <span className={'grid shrink-0 place-items-center rounded-full ' + (className ?? '')}
      style={{ width: size, height: size, background: bg, color: ink }}>
      {children}
    </span>
  );
}

/* the phone frame: 390 wide, the page margin, and room for the bar */
export function Screen({ children, inset = 0, bottom = 'nav' }: {
  children: ReactNode; inset?: number; bottom?: 'nav' | 'none' | 'bar';
}) {
  const pad = bottom === 'none' ? 'var(--sp-6)' : 'calc(var(--nav-h) + var(--sp-4))';
  return (
    <main
      className="relative mx-auto min-h-dvh w-full max-w-[430px] overflow-x-hidden"
      style={{ padding: `calc(var(--row-gap) + ${inset}px) var(--page-margin) ${pad}` }}
    >
      {children}
    </main>
  );
}

/* back disc (right-pointing in RTL), a small line, then the screen's title */
export function Back({ href, title, sub }: { href: string; title: string; sub?: string }) {
  return (
    <div className="flex items-center" style={{ gap: 'var(--sp-3)' }}>
      <Link href={href} aria-label="رجوع"
        className="grid shrink-0 place-items-center rounded-full"
        style={{ width: 'var(--q)', height: 'var(--q)', background: 'var(--disc-grey)', color: '#FFFFFF' }}>
        <ChevronRight size={18} strokeWidth={2.6} />
      </Link>
      <div className="min-w-0 flex-1">
        {sub && <p className="type-micro truncate" style={{ color: 'var(--top-grey)' }}>{sub}</p>}
        <p className="type-title truncate" style={{ color: '#FFFFFF' }}>{title}</p>
      </div>
    </div>
  );
}

export function SectionHead({ title, action, href, style }: {
  title: string; action?: string; href?: string; style?: CSSProperties;
}) {
  return (
    <div className="flex items-baseline justify-between" style={style}>
      <h2 className="type-heading" style={{ color: '#FFFFFF' }}>{title}</h2>
      {action && (
        <Link href={href ?? '#'} className="type-caption" style={{ color: 'hsl(var(--accent))' }}>{action}</Link>
      )}
    </div>
  );
}

export function ListCard({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <div className="overflow-hidden divide-y divide-[rgba(255,255,255,.07)]"
      style={{ background: 'var(--card-fill)', borderRadius: 'var(--r-tile)', ...style }}>
      {children}
    </div>
  );
}

export function Row({ obj, icon, title, meta, href, trailing, loading, first }: {
  obj?: string; icon?: ReactNode; title: string; meta?: string; href?: string;
  trailing?: ReactNode; loading?: boolean; first?: boolean;
}) {
  const body = (
    <>
      {obj && <Obj name={obj} size="var(--row-obj)" />}
      {icon && (
        <span className="grid shrink-0 place-items-center rounded-[var(--r-tile)]"
          style={{ width: 'var(--row-obj)', height: 'var(--row-obj)', background: '#2B2B2B', color: '#FFFFFF' }}>
          {icon}
        </span>
      )}
      <span className="min-w-0 flex-1">
        {loading ? (
          <span className="skel block" style={{ height: 'var(--fs-body)', width: '64%' }} />
        ) : (
          <span className="type-body block truncate" style={nameInk}>{title}</span>
        )}
        {meta && !loading && (
          <span className="type-micro mt-1 block truncate" style={{ color: 'hsl(var(--muted-foreground))' }}>{meta}</span>
        )}
      </span>
      {trailing ?? <ChevronLeft size={20} strokeWidth={2.2} className="shrink-0" style={{ color: 'hsl(var(--muted-foreground))' }} />}
    </>
  );
  const cls = 'flex w-full items-center text-start';
  const style: CSSProperties = {
    padding: first ? 'var(--sp-4) var(--card-pad) var(--sp-3)' : 'var(--sp-3) var(--card-pad)',
    gap: 'var(--sp-3)',
    minHeight: 'var(--row-h-sm)',
  };
  return href
    ? <Link href={href} className={cls} style={style}>{body}</Link>
    : <div className={cls} style={style}>{body}</div>;
}

export function Chip({ label, href, active }: { label: string; href: string; active?: boolean }) {
  return (
    <Link href={href} className="type-caption shrink-0 whitespace-nowrap rounded-[var(--r-pill)]"
      style={{
        padding: 'var(--sp-2) var(--sp-4)',
        background: active ? 'hsl(var(--accent))' : 'var(--card-fill)',
        color: active ? '#FFFFFF' : 'hsl(var(--muted-foreground))',
        fontWeight: active ? 700 : 400,
        fontFamily: active ? "'SanadBold', 'SanadDisplay', system-ui, sans-serif" : undefined,
      }}>
      {label}
    </Link>
  );
}

export function Chips({ children }: { children: ReactNode }) {
  return (
    <div className="flex overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      style={{ gap: 'var(--sp-2)', marginInline: 'calc(var(--page-margin) * -1)', paddingInline: 'var(--page-margin)' }}>
      {children}
    </div>
  );
}

export function Empty({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <div style={{ background: 'var(--card-fill)', borderRadius: 'var(--r-tile)', padding: 'var(--card-pad)' }}>
      <p className="type-title" style={{ color: '#FFFFFF' }}>{title}</p>
      {body && <p className="type-caption mt-1.5" style={{ color: 'hsl(var(--muted-foreground))' }}>{body}</p>}
      {action}
    </div>
  );
}

export function Btn({ children, href, tone = 'primary', full, icon }: {
  children: ReactNode; href?: string; tone?: 'primary' | 'ghost' | 'danger'; full?: boolean; icon?: ReactNode;
}) {
  const style: CSSProperties = {
    height: 'var(--btn-h)',
    paddingInline: 'var(--sp-6)',
    gap: 'var(--sp-2)',
    borderRadius: 'var(--r-pill)',
    background: tone === 'primary' ? 'hsl(var(--accent))' : 'transparent',
    color: tone === 'danger' ? 'var(--danger-ink)' : '#FFFFFF',
    border: tone === 'ghost' ? '1px solid rgba(255,255,255,.16)' : tone === 'danger' ? '1px solid rgba(240,72,79,.34)' : 'none',
    fontFamily: "'SanadBold', 'SanadDisplay', system-ui, sans-serif",
    fontWeight: 700,
    fontSize: 'var(--fs-body)',
    width: full ? '100%' : undefined,
  };
  const cls = 'inline-flex items-center justify-center';
  return href
    ? <Link href={href} className={cls} style={style}>{icon}{children}</Link>
    : <button type="button" className={cls} style={style}>{icon}{children}</button>;
}

/* the three-cell status strip: a dot, a label, a figure */
export function Strip({ items, loading }: { items: { label: string; value: string; dot: string }[]; loading?: boolean }) {
  return (
    <div className="flex items-center" style={{ height: 'var(--status-h)', background: 'var(--raised-fill)', borderRadius: 'var(--r-tile)' }}>
      {items.map(({ label, value, dot }, i) => (
        <div key={label} className="flex flex-1 items-center">
          {i > 0 && <span className="shrink-0" aria-hidden style={{ width: 'var(--hairline)', height: 'var(--sp-7)', background: 'rgba(255,255,255,.15)' }} />}
          <div className="flex flex-1 flex-col items-center justify-center gap-1">
            <span className="flex items-center" style={{ gap: 'var(--sp-2)' }}>
              <span className="rounded-full" aria-hidden style={{ width: 'var(--sp-2)', height: 'var(--sp-2)', background: dot }} />
              <span className="type-caption" style={{ color: 'rgba(255,255,255,.72)' }}>{label}</span>
            </span>
            {loading
              ? <span className="skel" style={{ width: 'var(--sp-6)', height: 'var(--fs-caption)' }} />
              : <span className="sanad-fig font-bold leading-none" style={{ color: '#FFFFFF', fontSize: 'var(--fs-figure-sm)' }}>{value}</span>}
          </div>
        </div>
      ))}
    </div>
  );
}

/* one honest panel in place of the figures, when the app cannot know them */
export function ErrorPanel({ title, body, icon }: { title: string; body: string; icon: ReactNode }) {
  return (
    <div className="sanad-card sanad-card-dark flex flex-col items-start justify-between"
      style={{ minHeight: 'calc(var(--card-h) * 2 + var(--card-gap))', padding: 'var(--card-pad-top) var(--card-pad) var(--card-pad)' }}>
      <Disc tone="dark">{icon}</Disc>
      <div>
        <p className="type-heading" style={{ color: '#FFFFFF' }}>{title}</p>
        <p className="type-body mt-2 max-w-[26ch]" style={{ color: 'hsl(var(--muted-foreground))' }}>{body}</p>
      </div>
    </div>
  );
}

export type State = 'empty' | 'full' | 'loading' | 'error';
export const readState = (raw?: string): State =>
  raw === 'full' || raw === 'loading' || raw === 'error' ? raw : 'empty';
export const readInset = (raw?: string) => Math.max(0, Math.min(120, Number(raw) || 0));
